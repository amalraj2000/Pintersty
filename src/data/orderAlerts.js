import { useCallback, useEffect, useMemo, useState } from 'react'

// Customer notifications: only "your order status changed" (Processing -> Packed -> Shipped -> Delivered / Cancelled, refunds).
// The server keeps no status history, so the orders are compared with the last snapshot kept in this browser (per customer).
// The first time ever, existing orders are just remembered. A change is noticed when the orders are refreshed (page load / visit).
const EVT = 'pt-order-alerts'
const key = (kind, email) => `pt_oa_${kind}_${String(email || '').toLowerCase()}`
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const fire = () => window.dispatchEvent(new Event(EVT))
const state = (o) => `${o.status || ''}|${o.payStatus || ''}`

const TEXT = {
  Processing: 'Your order is being processed.',
  Packed: 'Good news! Your order has been packed.',
  Shipped: 'Your order is on its way.',
  Delivered: 'Your order was delivered. Enjoy! 🎀',
  Cancelled: 'Your order was cancelled.',
}
const wording = (from, o) => {
  const [fs, fp] = from.split('|')
  if (o.payStatus === 'refunded' && fp !== 'refunded') return 'Your payment was refunded.'
  return TEXT[o.status] || `Order status: ${o.status}.`
}

// mount once (Header): notices status changes while a customer is logged in
export function useOrderAlertScanner(email, orders) {
  useEffect(() => {
    if (!email || !Array.isArray(orders)) return
    const sk = key('snap', email), ek = key('ev', email)
    const snap = read(sk, null)
    const next = Object.fromEntries(orders.map((o) => [o.id, state(o)]))
    if (!snap) { localStorage.setItem(sk, JSON.stringify(next)); return }
    const evs = []
    for (const o of orders) {
      const before = snap[o.id]
      if (before == null || before === state(o)) continue
      evs.push({ key: `${o.id}:${state(o)}:${Date.now()}`, orderId: o.id, status: o.status, text: wording(before, o), at: Date.now() })
    }
    // an order that disappeared from the list is not a status change: keep its old entry out of the snapshot
    localStorage.setItem(sk, JSON.stringify(next))
    if (evs.length) { localStorage.setItem(ek, JSON.stringify([...evs, ...read(ek, [])].slice(0, 60))); fire() }
  }, [email, orders])
}

export function useOrderAlerts(email) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const f = () => setTick((n) => n + 1)
    window.addEventListener(EVT, f)
    return () => window.removeEventListener(EVT, f)
  }, [])
  const list = useMemo(() => (email ? read(key('ev', email), []) : []), [email, tick]) // eslint-disable-line react-hooks/exhaustive-deps
  const seen = useMemo(() => (email ? Number(localStorage.getItem(key('seen', email)) || 0) : 0), [email, tick]) // eslint-disable-line react-hooks/exhaustive-deps
  const unread = list.filter((n) => n.at > seen).length
  const markAllRead = useCallback(() => { localStorage.setItem(key('seen', email), String(Date.now())); fire() }, [email])
  const clearAll = useCallback(() => { localStorage.setItem(key('ev', email), '[]'); localStorage.setItem(key('seen', email), String(Date.now())); fire() }, [email])
  return { list, seen, unread, markAllRead, clearAll }
}

export const alertAgo = (t) => {
  const s = Math.max(0, (Date.now() - t) / 1000)
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
