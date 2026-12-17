import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { byId } from '../data/products.js'
import { api } from '../api.js'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

function usePersisted(key, init) {
  const [v, setV] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}

export function StoreProvider({ children }) {
  const [cart, setCart] = usePersisted('pt_cart', [])
  const [wishlist, setWishlist] = usePersisted('pt_wish', [])
  const [user, setUser] = usePersisted('pt_user', null)
  const [orders, setOrders] = usePersisted('pt_orders', [])
  const [drawer, setDrawer] = useState(false)
  const [toast, setToast] = useState('')

  // keep the customer's order statuses in sync with what the admin sets
  useEffect(() => {
    if (!orders.length) return
    api('/api/orders/lookup', { method: 'POST', body: { ids: orders.map((o) => o.id) } }).then((r) => {
      const m = Object.fromEntries(r.orders.map((o) => [o.id, o]))
      setOrders((cur) => cur.map((o) => m[o.id] ? { ...o, status: m[o.id].status, tracking: m[o.id].tracking } : o))
    }).catch(() => {})
  }, [])

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t) }, [toast])

  const value = useMemo(() => {
    const lines = cart.map((l) => ({ ...l, product: byId(l.id) })).filter((l) => l.product?.visible)
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
    const count = lines.reduce((s, l) => s + l.qty, 0)
    return {
      cart, lines, subtotal, count, wishlist, user, orders, drawer, toast,
      openDrawer: () => setDrawer(true), closeDrawer: () => setDrawer(false),
      addToCart: (id, qty = 1, open = true) => {
        setCart((c) => c.some((l) => l.id === id) ? c.map((l) => l.id === id ? { ...l, qty: l.qty + qty } : l) : [...c, { id, qty }])
        setToast('Added to cart 🎀'); if (open) setDrawer(true)
      },
      setQty: (id, qty) => setCart((c) => qty <= 0 ? c.filter((l) => l.id !== id) : c.map((l) => l.id === id ? { ...l, qty } : l)),
      removeFromCart: (id) => setCart((c) => c.filter((l) => l.id !== id)),
      clearCart: () => setCart([]),
      toggleWish: (id) => setWishlist((w) => { const has = w.includes(id); setToast(has ? 'Removed from wishlist' : 'Saved to wishlist 💗'); return has ? w.filter((x) => x !== id) : [...w, id] }),
      login: (u) => { setUser(u); setToast(`Welcome, ${u.name} 💗`) },
      logout: () => setUser(null),
      placeOrder: async (details) => {
        const order = await api('/api/orders', { method: 'POST', body: { items: lines.map((l) => ({ id: l.id, qty: l.qty })), customer: details.customer, payment: details.payment, code: details.code } })
        const saved = { ...order, customer: details.customer }
        setOrders((o) => [saved, ...o]); setCart([]); return saved
      },
    }
  }, [cart, wishlist, user, orders, drawer, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
