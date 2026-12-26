import { createContext, useContext, useEffect, useRef, useState } from 'react'
import ConfirmLogout from '../components/ConfirmLogout.jsx'
import { useNavigate } from 'react-router-dom'
import { noteOwnChange } from './noticeSnap.js'
import { api, getToken, setToken } from '../api.js'
import { setCatalog, setSettings } from '../data/products.js'
import { setApproved } from '../data/reviews.js'

const Ctx = createContext(null)
export const useAdmin = () => useContext(Ctx)
export const PERMS = [['orders', 'Orders'], ['products', 'Products'], ['categories', 'Categories'], ['reviews', 'Reviews'], ['blog', 'Blog'], ['subscribers', 'Sweet drops'], ['coupons', 'Coupons'], ['refunds', 'Refund payments'], ['settings', 'Site settings']]

const clean = (x) => { const { soldOut, visible, ...r } = x; return r }
const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b))

export function AdminProvider({ children }) {
  const [data, setData] = useState(null)
  const [askOut, setAskOut] = useState(false)
  const navigate = useNavigate()
  const [status, setStatus] = useState(getToken() ? 'loading' : 'out') // loading | out | ready | error
  const [toasts, setToasts] = useState([])
  const dismiss = (id) => setToasts((l) => l.filter((t) => t.id !== id))
  const ERR = /exist|wrong|permission|couldn'?t|fail|error|reach|required|invalid|only|log in|must be/i
  const setFlash = (msg, type) => {
    if (!msg) return
    const id = Date.now() + Math.random()
    setToasts((l) => [...l.slice(-3), { id, msg, type: type || (ERR.test(msg) ? 'error' : 'success') }])
    setTimeout(() => dismiss(id), 4000)
  }
  const ref = useRef(null)
  ref.current = data

  const load = async () => {
    try {
      const d = await api('/api/admin/data', { admin: true }); setData(d); setStatus('ready')
      setCatalog({ categories: d.categories, products: d.products }); setSettings(d.settings)
      setApproved((d.reviews || []).filter((r) => r.status === 'approved'))
    } catch (e) {
      if (e.status === 401) { setToken(null); setStatus('out') } else { setStatus('error'); setFlash(e.message, 'error') }
    }
  }
  useEffect(() => { if (getToken()) load() }, [])

  const patch = (p) => {
    const next = { ...ref.current, ...p }
    setData(next)
    if (p.products || p.categories) setCatalog({ categories: next.categories, products: next.products })
    if (p.settings) setSettings(next.settings)
    if (p.reviews) setApproved(next.reviews.filter((r) => r.status === 'approved'))
  }
  const run = async (fn, okMsg) => {
    try {
      await fn()
      if (okMsg) setFlash(okMsg)
      return null
    } catch (e) {
      setFlash(e.message, 'error')
      load()
      return e.message
    }
  }
  async function syncList(kind, oldL, newL, key) {
    const keep = new Set(newL.map((x) => x[key]))
    await Promise.all([
      ...newL.filter((x) => { const o = oldL.find((y) => y[key] === x[key]); return !o || !same(o, x) }).map((x) => api(`/api/admin/${kind}/${x[key]}`, { method: 'PUT', admin: true, body: clean(x) })),
      ...oldL.filter((o) => !keep.has(o[key])).map((o) => api(`/api/admin/${kind}/${o[key]}`, { method: 'DELETE', admin: true })),
    ])
  }

  const me = data?.me || null
  const api2 = {
    status, me, toasts, dismiss, notify: setFlash, reload: load,
    admins: data?.admins || [], products: data?.products || [], categories: data?.categories || [], orders: data?.orders || [], customers: data?.customers || [], reviews: data?.reviews || [], posts: data?.posts || [], settings: data?.settings || {},
    can: (p) => !!me && ((me.role === 'super' || me.role === 'developer') || me.perms.includes(p)),
    login: async (email, password) => {
      try {
        const r = await api('/api/admin/login', { method: 'POST', body: { email: String(email || '').trim().toLowerCase(), password: String(password || '') } })
        if (!r.token) throw new Error('Login succeeded without a session token. Please try again.')
        setToken(r.token)
        setStatus('loading')
        try {
          const d = await api('/api/admin/data', { admin: true })
          setData(d); setStatus('ready')
          setCatalog({ categories: d.categories, products: d.products }); setSettings(d.settings)
          setApproved((d.reviews || []).filter((r) => r.status === 'approved'))
          return null
        } catch (e) {
          setToken(null); setData(null); setStatus('out')
          return `Signed in, but the admin workspace could not load: ${e.message}`
        }
      } catch (e) { setToken(null); setData(null); setStatus('out'); return e.message || 'Unable to sign in.' }
    },
    setupAdmin: async (name, email, password) => {
      try {
        const r = await api('/api/admin/setup', { method: 'POST', body: { name: String(name || '').trim(), email: String(email || '').trim().toLowerCase(), password: String(password || '') } })
        if (!r.token) throw new Error('Setup succeeded without a session token. Please try again.')
        setToken(r.token)
        setStatus('loading')
        const d = await api('/api/admin/data', { admin: true })
        setData(d); setStatus('ready')
        setCatalog({ categories: d.categories, products: d.products }); setSettings(d.settings)
        setApproved((d.reviews || []).filter((r) => r.status === 'approved'))
        return null
      } catch (e) { setToken(null); setData(null); setStatus('out'); return e.message || 'Unable to create admin account.' }
    },
    logout: () => setAskOut(true),
    saveAdmin: (a) => run(async () => { a.id ? await api(`/api/admin/admins/${a.id}`, { method: 'PATCH', admin: true, body: a }) : await api('/api/admin/admins', { method: 'POST', admin: true, body: a }); await load() }),
    deleteAdmin: (id) => run(async () => { await api(`/api/admin/admins/${id}`, { method: 'DELETE', admin: true }); await load() }),
    saveProfile: (f) => run(async () => { await api('/api/admin/profile', { method: 'PATCH', admin: true, body: f }); await load() }, 'Profile updated'),
    savePhoto: (photo) => run(async () => { await api('/api/admin/photo', { method: 'PUT', admin: true, body: { photo } }); await load() }, photo ? 'Photo updated' : 'Photo removed'),
    changePassword: (current, next) => run(async () => { const r = await api('/api/admin/password', { method: 'POST', admin: true, body: { current, next } }); if (r?.token) setToken(r.token) }, 'Password changed'),
    saveProducts: (list) => { const old = ref.current.products; patch({ products: list }); return run(() => syncList('products', old, list, 'id')) },
    renameCategory: (from, to) => run(async () => {
      await api(`/api/admin/categories/${from}/rename`, { method: 'POST', admin: true, body: { slug: to } })
      const cur = ref.current
      const next = { categories: cur.categories.map((c) => (c.slug === from ? { ...c, slug: to } : c)), products: cur.products.map((p) => (p.category === from ? { ...p, category: to } : p)) }
      ref.current = { ...cur, ...next }
      patch(next)
    }),
    saveCategories: (list) => { const old = ref.current.categories; patch({ categories: list }); return run(() => syncList('categories', old, list, 'slug')) },
    setReviews: (list) => { const old = ref.current.reviews; patch({ reviews: list }); return run(() => syncList('reviews', old, list, 'id')) },
    savePosts: (list) => { const old = ref.current.posts || []; patch({ posts: list }); return run(async () => { await syncList('posts', old, list, 'id'); await load() }) },
    // seasons: instant on screen, and only the tiny season part goes to the server (saveSettings would re-send every banner photo)
    saveSeasons: (seasons, seasonDates) => { patch({ settings: { ...ref.current.settings, seasons, seasonDates } }); return run(() => api('/api/admin/seasons', { method: 'PUT', admin: true, body: { seasons, seasonDates } })) },
    saveSettings: (s) => { patch({ settings: s }); return run(() => api('/api/admin/settings', { method: 'PUT', admin: true, body: s })) },
    updateOrder: (id, p) => { { const cur = ref.current.orders.find((o) => o.id === id); if (cur) noteOwnChange(ref.current.me?.id, cur, p) } patch({ orders: ref.current.orders.map((o) => o.id === id ? { ...o, ...p } : o) }); return run(() => api(`/api/admin/orders/${id}`, { method: 'PATCH', admin: true, body: p })) },
    deleteOrder: (id) => { patch({ orders: ref.current.orders.filter((o) => o.id !== id) }); return run(() => api(`/api/admin/orders/${id}`, { method: 'DELETE', admin: true })) },
  }
  const doLogout = () => { setAskOut(false); setToken(null); setData(null); setStatus('out'); navigate('/admin', { replace: true }) }
  return <Ctx.Provider value={api2}>{children}<ConfirmLogout open={askOut} what="admin" onCancel={() => setAskOut(false)} onConfirm={doLogout} /></Ctx.Provider>
}
