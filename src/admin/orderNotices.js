import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAdmin } from './adminStore.jsx'

// "New order" notifications: an order is unread when it is newer than the last time this admin opened the Notifications page.
// The last-seen time is kept per admin in this browser; the first time ever, existing orders count as already seen.
const key = (id) => `pt_admin_orders_seen_${id}`
const EVT = 'pt-orders-seen'

export function useOrderNotices() {
  const { orders, me } = useAdmin()
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(key(me?.id)) || 0))
  const list = useMemo(() => [...(orders || [])].sort((a, b) => new Date(b.date) - new Date(a.date)), [orders])
  useEffect(() => {
    const read = () => setSeen(Number(localStorage.getItem(key(me?.id)) || 0))
    window.addEventListener(EVT, read)
    return () => window.removeEventListener(EVT, read)
  }, [me?.id])
  // first run for this admin: nothing is "new" yet
  useEffect(() => {
    if (!me || localStorage.getItem(key(me.id)) != null || !orders) return
    const latest = list[0] ? new Date(list[0].date).getTime() : Date.now()
    localStorage.setItem(key(me.id), String(latest)); setSeen(latest)
  }, [me, orders, list])
  const unread = useMemo(() => list.filter((o) => new Date(o.date).getTime() > seen), [list, seen])
  const markAllRead = useCallback(() => {
    const latest = list[0] ? new Date(list[0].date).getTime() : Date.now()
    localStorage.setItem(key(me?.id), String(Math.max(latest, seen)))
    window.dispatchEvent(new Event(EVT))
  }, [list, me?.id, seen])
  return { list, unread, seen, markAllRead }
}

export const timeAgo = (d) => {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
