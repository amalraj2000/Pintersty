import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { api } from '../api.js'
import { products, byId, money } from '../data/products.js'

const STEPS = ['Order placed', 'Packed', 'Shipped', 'Delivered']
const stepOf = (status) => ({ Processing: 0, Packed: 1, Shipped: 2, Delivered: 3 }[status] ?? 0)
const eta = (iso) => new Date(new Date(iso).getTime() + 5 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export function Timeline({ status }) {
  const at = stepOf(status)
  return (
    <ol className="tl">{STEPS.map((s, i) => <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''}><i>{i < at ? <Icon n="check" size={13} sw={2.5} /> : i + 1}</i><span>{s}</span></li>)}</ol>
  )
}

export function OrderCard({ o, track }) {
  const items = o.items.map((i) => ({ ...i, p: byId(i.id) }))
  return (
    <div className="ocard">
      <div className="oc-top">
        <div><b>Order #{o.id}</b><small>{new Date(o.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
        <span className={`pill st-${o.status.toLowerCase()}`}>{o.status}</span>
      </div>
      {o.status !== 'Cancelled' && <Timeline status={o.status} />}
      {o.tracking?.number && <div className="oc-track"><Icon n="truck" size={16} /> {o.tracking.courier || 'Courier'} · Tracking no. <b>{o.tracking.number}</b>{o.tracking.note ? ` · ${o.tracking.note}` : ''}</div>}
      <div className="oc-items">
        {items.map((i) => (
          <div className="oc-item" key={i.id}>{i.p && <div className="oc-thumb"><Art p={i.p} /></div>}<div><span>{i.name}</span><small>Qty {i.qty} · {money(i.price)}</small></div></div>
        ))}
      </div>
      <div className="oc-foot"><span>Arriving by <b>{eta(o.date)}</b></span><span>Total <b>{money(o.total)}</b></span></div>
      {!track && <Link to="/track-order" className="oc-link">Track this order <Icon n="chevR" size={14} sw={2.2} /></Link>}
    </div>
  )
}

export function Login() {
  const { login, user } = useStore()
  const [mode, setMode] = useState('login')
  const [show, setShow] = useState(false)
  const nav = useNavigate()
  if (user) return <Navigate to="/account" />
  const submit = (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    login({ name: f.name || f.email.split('@')[0], email: f.email }); nav('/account')
  }
  return (
    <div className="container auth-wrap">
      <div className="auth">
        <aside className="auth-side">
          <span className="a-e e1"><Icon n="package" size={34} /></span><span className="a-e e2"><Icon n="gift" size={30} /></span><span className="a-e e3"><Icon n="flower" size={28} /></span><span className="a-e e4"><Icon n="sparkles" size={26} /></span>
          <h2>Welcome to<br />the Pouch Club</h2>
          <ul><li><Icon n="package" size={16} /> Track every order in one place</li><li><Icon n="heart" size={16} /> Save favourites to your wishlist</li><li><Icon n="check" size={16} /> Faster checkout, every time</li></ul>
        </aside>
        <div className="auth-form">
          <div className="auth-tabs"><button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Log in</button><button className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign up</button></div>
          <h1>{mode === 'login' ? 'Hello again!' : 'Join Pintersty'}</h1>
          <p className="muted">{mode === 'login' ? 'Log in to see your orders and wishlist.' : 'Create an account in a few seconds.'}</p>
          <form onSubmit={submit} className="stack" key={mode}>
            {mode === 'signup' && <label className="fld"><Icon n="user" size={20} /><input name="name" required placeholder="Full name" /></label>}
            <label className="fld"><Icon n="mail" size={20} /><input name="email" type="email" required placeholder="Email address" /></label>
            <label className="fld"><Icon n="bag" size={20} /><input name="password" type={show ? 'text' : 'password'} required minLength={6} placeholder="Password (6+ characters)" /><button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Show password"><Icon n="eye" size={20} /></button></label>
            <button className="btn block big">{mode === 'login' ? 'Log in' : 'Create my account'}</button>
          </form>
          <p className="center muted"><small>Demo: accounts are stored in this browser only.</small></p>
        </div>
      </div>
    </div>
  )
}

export function Account() {
  const { user, logout, orders, wishlist } = useStore()
  if (!user) return <Navigate to="/login" />
  const spent = orders.reduce((a, o) => a + o.total, 0)
  return (
    <div className="container section acct">
      <div className="prof">
        <span className="avatar">{user.name.trim()[0]?.toUpperCase()}</span>
        <div><h1>Hi, {user.name}</h1><p>{user.email}</p></div>
        <button className="btn ghost small" onClick={logout}>Log out</button>
      </div>
      <div className="stats">
        <Link to="/track-order"><b>{orders.length}</b><span>Orders</span></Link>
        <Link to="/wishlist"><b>{wishlist.length}</b><span>Wishlist</span></Link>
        <div><b>{money(spent).replace('.00', '')}</b><span>Total spent</span></div>
      </div>
      <h2 className="acct-h">Your orders</h2>
      {orders.length === 0
        ? <div className="empty"><Icon n="bag" size={44} /><h3>No orders yet</h3><p>Your cute finds will show up here.</p><Link to="/collections/all" className="btn">Start shopping</Link></div>
        : orders.map((o) => <OrderCard key={o.id} o={o} />)}
    </div>
  )
}

export function Wishlist() {
  const { wishlist } = useStore()
  const list = products.filter((p) => wishlist.includes(p.id))
  return (
    <div className="container section">
      <div className="pg-head"><h1 className="page-h">My Wishlist</h1>{list.length > 0 && <span className="count-pill">{list.length} item{list.length > 1 ? 's' : ''}</span>}</div>
      {list.length
        ? <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <div className="empty"><Icon n="heart" size={44} /><h3>Your wishlist is empty</h3><p>Tap the heart on anything you love and it will wait for you here.</p><Link to="/collections/all" className="btn">Browse products</Link></div>}
    </div>
  )
}

export function TrackOrder() {
  const { orders } = useStore()
  const [id, setId] = useState('')
  const [res, setRes] = useState(null)
  const [loading, setLoading] = useState(false)
  const track = (e) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setRes(null)
    api(`/api/orders/track?id=${encodeURIComponent(id.trim())}`)
      .then(setRes)
      .catch(() => setRes('none'))
      .finally(() => setLoading(false))
  }
  return (
    <div className="container section narrow">
      <div className="track-hero"><Icon n="package" size={44} /><h1>Track your order</h1><p>Enter your order number to see where your parcel is.</p></div>
      <form className="track-form" onSubmit={track}>
        <label className="fld"><Icon n="search" size={20} /><input value={id} onChange={(e) => setId(e.target.value)} placeholder="Order number, e.g. PT1234567" required /></label>
        <button className="btn" disabled={loading}>
          {loading ? <><span className="btn-spin" aria-hidden="true" /> Tracking…</> : 'Track'}
        </button>
      </form>
      {res === 'none' && <div className="empty small"><Icon n="search" size={38} /><h3>We couldn't find that order</h3><p>Check the number, or log in on the device you ordered from.</p></div>}
      {res && res !== 'none' && <OrderCard o={res} track />}
      {!res && orders.length > 0 && <><h2 className="acct-h">Recent orders</h2>{orders.slice(0, 3).map((o) => <OrderCard key={o.id} o={o} track />)}</>}
    </div>
  )
}
