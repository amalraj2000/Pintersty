import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { api, getToken, setToken } from '../api.js'
import { setCatalog, setSettings } from '../data/products.js'

const Ctx = createContext(null)
export const useAdmin = () => useContext(Ctx)
export const PERMS = [['orders', 'Orders'], ['products', 'Products'], ['categories', 'Categories'], ['reviews', 'Reviews'], ['settings', 'Site settings']]

const clean = (x) => { const { soldOut, visible, ...r } = x; return r }
const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b))

export function AdminProvider({ children }) {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState(getToken() ? 'loading' : 'out') // loading | out | ready | error
  const [flash, setFlash] = useState('')
  const ref = useRef(null)
  ref.current = data
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(''), 2600); return () => clearTimeout(t) }, [flash])

  const load = async () => {
    try {
      const d = await api('/api/admin/data', { admin: true }); setData(d); setStatus('ready')
      setCatalog({ categories: d.categories, products: d.products }); setSettings(d.settings)
    } catch (e) {
      if (e.status === 401) { setToken(null); setStatus('out') } else { setStatus('error'); setFlash(e.message) }
    }
  }
  useEffect(() => { if (getToken()) load() }, [])

  const patch = (p) => { const next = { ...ref.current, ...p }; setData(next); if (p.products || p.categories) setCatalog({ categories: next.categories, products: next.products }); if (p.settings) setSettings(next.settings) }
  const run = async (fn, okMsg) => { try { await fn(); if (okMsg) setFlash(okMsg); return null } catch (e) { setFlash(e.message); load(); return e.message } }
  async function syncList(kind, oldL, newL, key) {
    const keep = new Set(newL.map((x) => x[key]))
    for (const x of newL) { const o = oldL.find((y) => y[key] === x[key]); if (!o || !same(o, x)) await api(`/api/admin/${kind}/${x[key]}`, { method: 'PUT', admin: true, body: clean(x) }) }
    for (const o of oldL) if (!keep.has(o[key])) await api(`/api/admin/${kind}/${o[key]}`, { method: 'DELETE', admin: true })
  }

  const me = data?.me || null
  const api2 = {
    status, me, flash, notify: setFlash, reload: load,
    admins: data?.admins || [], products: data?.products || [], categories: data?.categories || [], orders: data?.orders || [], reviews: data?.reviews || [], settings: data?.settings || {},
    can: (p) => !!me && (me.role === 'super' || me.perms.includes(p)),
    login: async (email, password) => {
      try { const r = await api('/api/admin/login', { method: 'POST', body: { email, password } }); setToken(r.token); setStatus('loading'); await load(); return null } catch (e) { return e.message }
    },
    logout: () => { setToken(null); setData(null); setStatus('out') },
    saveAdmin: (a) => run(async () => { a.id ? await api(`/api/admin/admins/${a.id}`, { method: 'PATCH', admin: true, body: a }) : await api('/api/admin/admins', { method: 'POST', admin: true, body: a }); await load() }),
    deleteAdmin: (id) => run(async () => { await api(`/api/admin/admins/${id}`, { method: 'DELETE', admin: true }); await load() }),
    saveProfile: (f) => run(async () => { await api('/api/admin/profile', { method: 'PATCH', admin: true, body: f }); await load() }, 'Profile updated ✓'),
    changePassword: (current, next) => run(() => api('/api/admin/password', { method: 'POST', admin: true, body: { current, next } }), 'Password changed ✓'),
    saveProducts: (list) => { const old = ref.current.products; patch({ products: list }); return run(() => syncList('products', old, list, 'id')) },
    saveCategories: (list) => { const old = ref.current.categories; patch({ categories: list }); return run(() => syncList('categories', old, list, 'slug')) },
    setReviews: (list) => { const old = ref.current.reviews; patch({ reviews: list }); return run(() => syncList('reviews', old, list, 'id')) },
    saveSettings: (s) => { patch({ settings: s }); return run(() => api('/api/admin/settings', { method: 'PUT', admin: true, body: s })) },
    updateOrder: (id, p) => { patch({ orders: ref.current.orders.map((o) => o.id === id ? { ...o, ...p } : o) }); return run(() => api(`/api/admin/orders/${id}`, { method: 'PATCH', admin: true, body: p })) },
    deleteOrder: (id) => { patch({ orders: ref.current.orders.filter((o) => o.id !== id) }); return run(() => api(`/api/admin/orders/${id}`, { method: 'DELETE', admin: true })) },
    importOrders: (list) => run(async () => { await api('/api/admin/orders/import', { method: 'POST', admin: true, body: { orders: list } }); await load() }, 'Sample orders added ✓'),
  }
  return <Ctx.Provider value={api2}>{children}</Ctx.Provider>
}
