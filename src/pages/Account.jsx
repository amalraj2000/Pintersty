import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import AuthForm from '../components/AuthForm.jsx'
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
      <div className="oc-foot"><span>Arriving by <b>{eta(o.date)}</b></span><span>Total <b className="pr">{money(o.total)}</b></span></div>
      {!track && <Link to="/track-order" className="oc-link">Track this order <Icon n="chevR" size={14} sw={2.2} /></Link>}
    </div>
  )
}

export function Login() {
  const { user } = useStore()
  if (user) return <Navigate to="/account" />
  return (
    <div className="container auth-wrap">
      <div className="auth">
        <aside className="auth-side">
          <span className="a-e e1"><Icon n="package" size={34} /></span><span className="a-e e2"><Icon n="gift" size={30} /></span><span className="a-e e3"><Icon n="flower" size={28} /></span><span className="a-e e4"><Icon n="sparkles" size={26} /></span>
          <h2>Welcome to<br />the Pouch Club</h2>
          <ul><li><Icon n="package" size={16} /> Track every order in one place</li><li><Icon n="heart" size={16} /> Save favourites to your wishlist</li><li><Icon n="check" size={16} /> Faster checkout, every time</li></ul>
        </aside>
        <AuthForm />
      </div>
    </div>
  )
}

const TABS = [['overview', 'Overview', 'home'], ['orders', 'My orders', 'package'], ['wishlist', 'Wishlist', 'heart'], ['profile', 'Profile', 'user']]
const fmtDate = (iso, long) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: long ? 'numeric' : undefined })

function OrderRow({ o }) {
  const items = o.items.map((i) => ({ ...i, p: byId(i.id) }))
  return (
    <div className="dash-order">
      <div className="do-thumbs">{items.slice(0, 3).map((i) => <span key={i.id}>{i.p && <Art p={i.p} />}</span>)}{items.length > 3 && <em>+{items.length - 3}</em>}</div>
      <div className="do-main"><b>Order #{o.id}</b><small>{fmtDate(o.date, true)} · {items.reduce((n, i) => n + i.qty, 0)} item{items.reduce((n, i) => n + i.qty, 0) > 1 ? 's' : ''}</small></div>
      <span className={`pill st-${o.status.toLowerCase()}`}>{o.status}</span>
      <b className="do-total pr">{money(o.total)}</b>
      <Link to="/track-order" className="do-link" aria-label={`Track order ${o.id}`}>Track <Icon n="chevR" size={14} sw={2.2} /></Link>
    </div>
  )
}

export function Account() {
  const { user, logout, orders, wishlist } = useStore()
  const [params, setParams] = useSearchParams()
  if (!user) return <Navigate to="/login" />
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview'
  const go = (k) => setParams(k === 'overview' ? {} : { tab: k })
  const spent = orders.reduce((a, o) => a + (o.status === 'Cancelled' ? 0 : o.total), 0)
  const active = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status))
  const saved = products.filter((p) => wishlist.includes(p.id))
  const first = user.name.trim().split(' ')[0]

  return (
    <div className="container section dash">
      <aside className="dash-side">
        <div className="dash-me">
          <span className="avatar">{user.name.trim()[0]?.toUpperCase()}</span>
          <div><b>{user.name}</b><small>{user.email}</small></div>
        </div>
        <nav className="dash-nav" aria-label="Account">
          {TABS.map(([k, label, icon]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined}>
              <Icon n={icon} size={19} /><span>{label}</span>
              {k === 'orders' && orders.length > 0 && <em>{orders.length}</em>}
              {k === 'wishlist' && wishlist.length > 0 && <em>{wishlist.length}</em>}
            </button>
          ))}
        </nav>
        <button className="dash-out" onClick={logout}>Log out</button>
      </aside>

      <section className="dash-main">
        {tab === 'overview' && (
          <>
            <div className="dash-hello"><div><h1>Hi, {first} 👋</h1><p>Here’s what’s happening with your account.</p></div><Link to="/collections/all" className="btn">Continue shopping</Link></div>
            <div className="dash-stats">
              <button onClick={() => go('orders')}><span className="ds-ic"><Icon n="package" size={22} /></span><b>{orders.length}</b><small>Total orders</small></button>
              <button onClick={() => go('orders')}><span className="ds-ic"><Icon n="truck" size={22} /></span><b>{active.length}</b><small>On the way</small></button>
              <button onClick={() => go('wishlist')}><span className="ds-ic"><Icon n="heart" size={22} /></span><b>{wishlist.length}</b><small>Saved items</small></button>
              <div><span className="ds-ic"><Icon n="bag" size={22} /></span><b className="pr">{money(spent)}</b><small>Total spent</small></div>
            </div>
            <div className="dash-card">
              <div className="dc-h"><h2>Recent orders</h2>{orders.length > 3 && <button className="link" onClick={() => go('orders')}>View all</button>}</div>
              {orders.length === 0
                ? <div className="dash-empty"><Icon n="bag" size={40} /><h3>No orders yet</h3><p>Your cute finds will show up here.</p><Link to="/collections/all" className="btn">Start shopping</Link></div>
                : orders.slice(0, 3).map((o) => <OrderRow key={o.id} o={o} />)}
            </div>
          </>
        )}

        {tab === 'orders' && (
          <>
            <div className="dash-hello"><div><h1>My orders</h1><p>Track and review everything you’ve ordered.</p></div></div>
            {orders.length === 0
              ? <div className="dash-card"><div className="dash-empty"><Icon n="bag" size={40} /><h3>No orders yet</h3><p>Your cute finds will show up here.</p><Link to="/collections/all" className="btn">Start shopping</Link></div></div>
              : orders.map((o) => <OrderCard key={o.id} o={o} />)}
          </>
        )}

        {tab === 'wishlist' && (
          <>
            <div className="dash-hello"><div><h1>Wishlist</h1><p>Things you’ve saved for later.</p></div></div>
            {saved.length
              ? <div className="grid dash-grid">{saved.map((p) => <ProductCard key={p.id} p={p} />)}</div>
              : <div className="dash-card"><div className="dash-empty"><Icon n="heart" size={40} /><h3>Your wishlist is empty</h3><p>Tap the heart on anything you love and it will wait for you here.</p><Link to="/collections/all" className="btn">Browse products</Link></div></div>}
          </>
        )}

        {tab === 'profile' && (
          <>
            <div className="dash-hello"><div><h1>Profile</h1><p>Your account details.</p></div></div>
            <div className="dash-card">
              <dl className="dash-dl">
                <div><dt>Full name</dt><dd>{user.name}</dd></div>
                <div><dt>Email</dt><dd>{user.email}</dd></div>
                {user.phone && <div><dt>Phone</dt><dd>{user.phone}</dd></div>}
                {user.created && <div><dt>Member since</dt><dd>{fmtDate(user.created, true)}</dd></div>}
              </dl>
              <p className="muted dash-note">Need to change something? Message us on WhatsApp or email hello@pintersty.com.</p>
            </div>
          </>
        )}
      </section>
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
        ? <div className="pgrid">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <div className="empty wl-empty"><Icon n="heart" size={30} /><h3>Nothing saved yet</h3><p>Tap the heart on anything you love.</p><Link to="/collections/all" className="btn sm">Browse products</Link></div>}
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
