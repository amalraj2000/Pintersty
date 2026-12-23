// tiny helpers shared by the admin store and the notifications hook (no imports, so no circular dependency)
export const K = { seen: (id) => `pt_admin_seen_${id}`, snap: (id) => `pt_admin_order_snap_${id}`, ev: (id) => `pt_admin_status_events_${id}` }
export const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
export const state = (o) => `${o.status || ''}|${o.payStatus || ''}`
export const snapOf = (orders) => Object.fromEntries((orders || []).map((o) => [o.id, state(o)]))

// called when this admin changes an order, so the change is not shown back to them as a notification
export function noteOwnChange(adminId, order, patch) {
  if (!adminId) return
  const snap = read(K.snap(adminId), null)
  if (!snap) return
  snap[order.id] = state({ ...order, ...patch })
  localStorage.setItem(K.snap(adminId), JSON.stringify(snap))
}
