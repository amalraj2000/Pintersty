// import { prefetchGifts, peekGifts } from '../data/freeGifts.js'
import { useNavigate } from 'react-router-dom'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { byId, variantComplete, catalogFresh } from '../data/products.js'
import { clearAddrsCache, fetchAddrs } from '../data/addresses.js'
import ConfirmLogout from '../components/ConfirmLogout.jsx'
import { api, getCustomerToken, setCustomerToken } from '../api.js'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

function usePersisted(key, init) {
  const [v, setV] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}

export function StoreProvider({ children, catalogVersion = 0 }) {
  const [cart, setCart] = usePersisted('pt_cart', [])
  // useEffect(() => { if (cart.length && !peekGifts().length) prefetchGifts() }, [cart.length]) // warm the free-gift choices while the shopper is still browsing
  const [wishlist, setWishlist] = usePersisted('pt_wish', [])
  const [user, setUser] = usePersisted('pt_user', null)
  const [orders, setOrders] = usePersisted('pt_orders', [])
  const [drawer, setDrawer] = useState(false)
  const [askOut, setAskOut] = useState(false)
  const navigate = useNavigate()
  const [toast, setToast] = useState('')
  const [auth, setAuth] = useState(null) // { mode, pending } while the login/sign-up popup is open

  // keep the customer's order statuses in sync with what the admin sets
  useEffect(() => {
    if (!orders.length) return
    api('/api/orders/lookup', { method: 'POST', body: { ids: orders.map((o) => o.id) } }).then((r) => {
      const m = Object.fromEntries(r.orders.map((o) => [o.id, o]))
      setOrders((cur) => cur.map((o) => m[o.id] ? { ...o, status: m[o.id].status, tracking: m[o.id].tracking, payStatus: m[o.id].payStatus, refunded: m[o.id].refunded } : o))
    }).catch(() => {})
  }, [])

  // verify the saved customer session and pull their orders from the database
  useEffect(() => {
    if (!getCustomerToken()) { if (user) setUser(null); return }
    if (user?.email) fetchAddrs(user.email).catch(() => {}) // warm the saved-address cache so checkout opens instantly
    api('/api/customer/me', { customer: true }).then((r) => setUser((u) => ({ ...u, ...r.customer }))).catch((e) => { if (e.status === 401 || e.status === 403) { setCustomerToken(null); setUser(null) } })
  }, [])
  useEffect(() => {
    if (!user) return
    api('/api/customer/orders', { customer: true }).then((r) => setOrders((cur) => {
      const m = new Map(cur.map((o) => [o.id, o])); r.orders.forEach((o) => m.set(o.id, { ...m.get(o.id), ...o }))
      return [...m.values()].sort((a, b) => new Date(b.date) - new Date(a.date))
    })).catch(() => {})
  }, [user?.email])

  // stock can drop while a cart is saved (or sit in another tab): once the real catalog has loaded, trim the cart to what is still in stock
  useEffect(() => {
    if (!cart.length) return
    const t = setTimeout(() => {
      if (!catalogFresh) return
      const left = {}; let changed = false, gone = 0
      const next = cart.map((l) => {
        const p = byId(l.id); const s = p && Number.isFinite(Number(p.stock)) ? Math.max(0, Math.floor(Number(p.stock))) : Infinity
        left[l.id] ??= s
        const take = Math.min(l.qty, left[l.id]); left[l.id] -= take
        if (take !== l.qty) { changed = true; if (take <= 0) gone++ }
        return take === l.qty ? l : { ...l, qty: take }
      }).filter((l) => l.qty > 0)
      if (changed) { setCart(next); setToast(gone ? 'Some items sold out and were removed from your cart' : 'We updated your cart to what is in stock') }
    }, 1200)
    return () => clearTimeout(t)
  }, [cart, catalogVersion])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t) }, [toast])

  const value = useMemo(() => {
    const lines = cart.map((l) => ({ ...l, product: byId(l.id) })).filter((l) => l.product?.visible)
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
    const count = lines.reduce((s, l) => s + l.qty, 0)
    // stock rules: a cart can never hold more of a product than is in stock (all colours/options of one product share its stock)
    const stockOf = (id) => { const p = byId(id); return p && Number.isFinite(Number(p.stock)) ? Math.max(0, Math.floor(Number(p.stock))) : Infinity }
    const inCart = (id, exceptColor) => cart.reduce((n, l) => (l.id === id && (exceptColor === undefined || (l.color || '') !== exceptColor) ? n + l.qty : n), 0)
    const room = (id) => stockOf(id) - inCart(id)
    return {
      cart, lines, subtotal, count, wishlist, user, orders, drawer, toast, dismissToast: () => setToast(''),
      openDrawer: () => setDrawer(true), closeDrawer: () => setDrawer(false),
      auth, openAuth: (mode = 'login') => setAuth({ mode }), closeAuth: () => setAuth(null),
      addToCart: (id, qty = 1, open = true, color = '') => {
        if (!variantComplete(byId(id), color)) { setToast('Please choose your options first'); return false }
        const left = room(id)
        if (left <= 0) { setToast(stockOf(id) <= 0 ? 'Sorry, this item is sold out' : `Only ${stockOf(id)} in stock, and they are all in your cart`); return false }
        if (qty > left) { setToast(`Only ${stockOf(id)} in stock: added ${left}`); qty = left }
        setCart((c) => c.some((l) => l.id === id && (l.color || '') === color) ? c.map((l) => l.id === id && (l.color || '') === color ? { ...l, qty: l.qty + qty } : l) : [...c, { id, qty, color }])
        if (open) setDrawer(true)
        return true
      },
      setQty: (id, qty, color = '') => { const cap = Math.max(0, stockOf(id) - inCart(id, color)); if (qty > cap) { setToast(`Only ${stockOf(id)} in stock`); qty = cap } setCart((c) => qty <= 0 ? c.filter((l) => !(l.id === id && (l.color || '') === color)) : c.map((l) => l.id === id && (l.color || '') === color ? { ...l, qty } : l)) },
      room,
      removeFromCart: (id, color = '') => setCart((c) => c.filter((l) => !(l.id === id && (l.color || '') === color))),
      clearCart: () => setCart([]),
      toggleWish: (id) => { if (!user) { setAuth({ mode: 'login' }); return } setWishlist((w) => { const has = w.includes(id); return has ? w.filter((x) => x !== id) : [...w, id] }) },
      // called after a successful login / sign-up; finishes any "Add to Pouch" that triggered the popup
      login: ({ token, customer }) => {
        setCustomerToken(token); setUser(customer)
        if (customer?.email) fetchAddrs(customer.email).catch(() => {}) // load their saved addresses right at login so checkout opens with them already there
        const pending = auth?.pending
        setAuth(null)
        if (pending?.checkout) { navigate('/checkout'); return }
        if (pending?.id != null) {
          const pc = pending.color || ''
          setCart((c) => c.some((l) => l.id === pending.id && (l.color || '') === pc) ? c.map((l) => l.id === pending.id && (l.color || '') === pc ? { ...l, qty: l.qty + pending.qty } : l) : [...c, { id: pending.id, qty: pending.qty, color: pc }])
          if (pending.open) setDrawer(true)
        }
      },
      // buying needs an account: guests are asked to log in first and then continue to checkout
      goCheckout: () => { if (!user) { setAuth({ mode: 'login', pending: { checkout: true } }); return false } navigate('/checkout'); return true },
      logout: () => setAskOut(true),
      setPhoto: async (photo) => {
        const r = await api('/api/customer/photo', { method: 'PUT', customer: true, body: { photo } })
        setUser((u) => ({ ...u, photo: r.photo }))
      },
      reviewItem: async (orderId, productId, rating, text) => {
        await api('/api/customer/reviews', { method: 'POST', customer: true, body: { orderId, productId, rating, text } })
        setOrders((cur) => cur.map((o) => (o.id === orderId ? { ...o, reviewed: [...(o.reviewed || []), Number(productId)] } : o)))
      },
      updateProfile: async (d) => {
        const r = await api('/api/customer/me', { method: 'PATCH', customer: true, body: d })
        setUser((u) => ({ ...u, ...r.customer })); return r.customer
      },
      placeOrder: async (details) => {
        const order = await api('/api/orders', { method: 'POST', customer: true, retries: 2, timeout: 30000, body: { idempotencyKey: details.idempotencyKey, items: lines.map((l) => ({ id: l.id, qty: l.qty, color: l.color || '' })), customer: details.customer, payment: details.payment, code: details.code, addressId: details.addressId, gifts: details.gifts || [], giftWrap: details.giftWrap === true } })
        if (user && details.customer?.name) setUser((u) => (u ? { ...u, name: details.customer.name } : u)) // keep the account name in step with the name used at checkout
        const saved = { ...order, customer: details.customer }
        if (order.pay) return saved // online payment: the order only joins the account (and the cart only empties) once Razorpay confirms it
        setOrders((o) => [saved, ...o]); setCart([]); return saved
      },
      // after Razorpay confirms the payment: check the signature with the server, then finish the order
      confirmOnline: async (order, resp) => {
        const r = await api('/api/payments/verify', { method: 'POST', timeout: 30000, retries: 2, body: { orderId: order.id, ...resp } })
        const saved = { ...order, ...r.order, customer: order.customer }; delete saved.pay
        setOrders((o) => [saved, ...o.filter((x) => x.id !== saved.id)]); setCart([]); return saved
      },
      // the customer closed the payment window or it failed: release the held stock, keep the cart
      abandonOnline: (order, reason) => api('/api/payments/fail', { method: 'POST', body: { orderId: order.id, razorpay_order_id: order.pay?.rzpOrderId, reason } }).catch(() => {}),
    }
  }, [cart, wishlist, user, orders, drawer, toast, auth, catalogVersion]) // catalogVersion: the cart's lines and stock are looked up in the catalog, so they must be recomputed when it (re)loads

  const doLogout = () => { setAskOut(false); setCustomerToken(null); clearAddrsCache(); setUser(null); setOrders([]); setCart([]); setWishlist([]); setDrawer(false); navigate('/', { replace: true }); window.scrollTo(0, 0) }
  return <Ctx.Provider value={value}>{children}<ConfirmLogout open={askOut} onCancel={() => setAskOut(false)} onConfirm={doLogout} /></Ctx.Provider>
}
