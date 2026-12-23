import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAdmin } from './adminStore.jsx'
import { K, read, state, snapOf } from './noticeSnap.js'

// Admin notifications: new orders, new customer sign-ups and order status / payment changes.
// Everything is "unread" when it is newer than the last time this admin pressed "Mark all read" (kept per admin in this browser).
// The first time ever, what already exists counts as seen. Status changes are detected by comparing the orders with the last
// snapshot of them (the server keeps no history); changes made by this admin themself are not reported back to them.
const EVT = 'pt-notices-changed'
const num = (v) => { const n = new Date(v).getTime(); return Number.isFinite(n) ? n : 0 }
const fire = () => window.dispatchEvent(new Event(EVT))

const nameOf = (o) => (o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email || 'Customer' : 'Customer')
const payWord = (s) => ({ paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded', created: 'Awaiting payment' }[s] || s)

// mounted once (in the bell): detects status / payment changes in the orders list
export function useStatusWatcher() {
  const { orders, me } = useAdmin()
  useEffect(() => {
    if (!me || !orders) return
    const snap = read(K.snap(me.id), null)
    const next = snapOf(orders)
    if (!snap) { localStorage.setItem(K.snap(me.id), JSON.stringify(next)); return }
    const evs = []
    for (const o of orders) {
      const before = snap[o.id]
      if (before == null || before === state(o)) continue
      const [bs, bp] = before.split('|')
      const parts = []
      if (bs !== (o.status || '')) parts.push(`${bs || '—'} → ${o.status}`)
      if (bp !== (o.payStatus || '') && o.payStatus) parts.push(payWord(o.payStatus))
      evs.push({ key: `${o.id}:${state(o)}:${Date.now()}`, type: 'status', orderId: o.id, text: parts.join(' · '), who: nameOf(o), at: Date.now() })
    }
    localStorage.setItem(K.snap(me.id), JSON.stringify(next))
    if (evs.length) { localStorage.setItem(K.ev(me.id), JSON.stringify([...evs, ...read(K.ev(me.id), [])].slice(0, 100))); fire() }
  }, [orders, me])
}

export function useOrderNotices() {
  const { orders, customers, reviews, products, me } = useAdmin()
  const id = me?.id
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const f = () => setTick((n) => n + 1)
    window.addEventListener(EVT, f)
    return () => window.removeEventListener(EVT, f)
  }, [])
  const seen = useMemo(() => Number(localStorage.getItem(K.seen(id)) || 0), [id, tick]) // eslint-disable-line react-hooks/exhaustive-deps
  const events = useMemo(() => read(K.ev(id), []), [id, tick]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => {
    const a = (orders || []).map((o) => ({ key: `o${o.id}`, type: 'order', at: num(o.date), title: `New order #${o.id}`, sub: `${nameOf(o)} · ₹${Number(o.total || 0).toLocaleString('en-IN')}`, to: `/admin/orders?order=${encodeURIComponent(o.id)}` }))
    const b = (customers || []).map((c) => ({ key: `u${c.id}`, type: 'user', at: num(c.created), title: 'New customer joined', sub: `${c.name || 'Customer'}${c.email ? ` · ${c.email}` : ''}`, to: '/admin/customers' }))
    const pn = (id) => (products || []).find((x) => x.id === Number(id))?.name || `Product #${id}`
    const r = (reviews || []).map((v) => ({ key: `r${v.id}`, type: 'review', at: num(v.date), title: `New review · ${'★'.repeat(Math.max(1, Math.min(5, v.rating || 0)))}`, sub: `${v.name || 'Customer'} on ${pn(v.productId)}${v.text ? ` — “${String(v.text).slice(0, 60)}”` : ''}${v.status === 'pending' ? ' · awaiting approval' : ''}`, to: '/admin/reviews' }))
    const c = events.map((e) => ({ key: e.key, type: 'status', at: e.at, title: `Order #${e.orderId} updated`, sub: `${e.text}${e.who ? ` · ${e.who}` : ''}`, to: `/admin/orders?order=${encodeURIComponent(e.orderId)}` }))
    return [...a, ...b, ...r, ...c].sort((x, y) => y.at - x.at)
  }, [orders, customers, reviews, products, events])
  // first run for this admin: whatever already exists counts as seen
  useEffect(() => {
    if (!id || !orders || localStorage.getItem(K.seen(id)) != null) return
    localStorage.setItem(K.seen(id), String(Math.max(Date.now() - 1000, ...list.map((n) => n.at))))
    fire()
  }, [id, orders, list])
  const unread = useMemo(() => list.filter((n) => n.at > seen), [list, seen])
  const markAllRead = useCallback(() => {
    localStorage.setItem(K.seen(id), String(Math.max(Date.now(), seen)))
    fire()
  }, [id, seen])
  return { list, unread, seen, markAllRead }
}

export const timeAgo = (d) => {
  const t = typeof d === 'number' ? d : new Date(d).getTime()
  const s = Math.max(0, (Date.now() - t) / 1000)
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
