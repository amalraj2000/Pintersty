import EmptyWishlist from '../components/EmptyWishlist.jsx'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import AuthForm from '../components/AuthForm.jsx'
import { api } from '../api.js'
import { rules, cleanPhone } from '../data/validate.js'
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
          <div className="oc-item" key={i.id + (i.color || "")}>{i.p && <div className="oc-thumb"><Art p={i.p} /></div>}<div><span>{i.name}{i.color ? ` · ${i.color}` : ''}</span><small>Qty {i.qty} · {money(i.price)}</small></div></div>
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

function ProfileCard() {
  const { user, updateProfile } = useStore()
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState({ name: user.name || '', phone: user.phone || '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const open = () => { setF({ name: user.name || '', phone: user.phone || '' }); setErr({}); setMsg(''); setEdit(true) }
  const set = (k, v) => { setF((x) => ({ ...x, [k]: k === 'phone' ? v.replace(/[^\d+\s-]/g, '') : v })); setErr((e) => ({ ...e, [k]: '' })) }
  const save = async (e) => {
    e.preventDefault()
    const er = { name: rules.name(f.name), phone: rules.phone(f.phone) }
    if (er.name || er.phone) return setErr(er)
    setBusy(true); setMsg('')
    try { await updateProfile({ name: f.name, phone: cleanPhone(f.phone) }); setEdit(false); setMsg('Profile updated') }
    catch (x) { setErr(x.fields || {}); if (!x.fields) setMsg(x.message || 'Could not save. Try again.') }
    setBusy(false)
  }
  return (
    <div className="pf">
      <div className="pf-card">
        <div className="pf-top">
          <h2>Your details</h2>
          {!edit && <button type="button" className="btn sm ghost pf-edit" onClick={open}><Icon n="edit" size={15} /> Edit</button>}
        </div>
        {msg && !edit && <p className="pf-msg" role="status"><Icon n="check" size={16} sw={2.4} /> {msg}</p>}
        {edit ? (
          <form className="pf-form" onSubmit={save} noValidate>
            <label className="pf-f">Full name
              <input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={60} autoComplete="name" aria-invalid={!!err.name} />
              {err.name && <span className="fld-err">{err.name}</span>}
            </label>
            <label className="pf-f">Mobile number
              <input value={f.phone} onChange={(e) => set('phone', e.target.value)} inputMode="numeric" maxLength={16} autoComplete="tel" aria-invalid={!!err.phone} />
              {err.phone && <span className="fld-err">{err.phone}</span>}
            </label>
            <label className="pf-f">Email <small>(your login, can’t be changed)</small>
              <input value={user.email} disabled />
            </label>
            {msg && <p className="error">{msg}</p>}
            <div className="pf-acts">
              <button type="button" className="btn ghost" onClick={() => setEdit(false)} disabled={busy}>Cancel</button>
              <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        ) : (
          <dl className="pf-list">
            <div><dt>Full name</dt><dd>{user.name}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Mobile</dt><dd>{user.phone || <em>Not added</em>}</dd></div>
          </dl>
        )}
      </div>
    </div>
  )
}

export function Account() {
  const { user, logout, orders, wishlist } = useStore()
  const [params, setParams] = useSearchParams()
  if (!user) return <Navigate to="/" replace />
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview'
  const go = (k) => setParams(k === 'overview' ? {} : { tab: k })
  const saved = products.filter((p) => wishlist.includes(p.id))
  const first = user.name.trim().split(' ')[0]

  return (
    <div className="container section dash">
      {/* desktop: the account tabs live in the header; phone/tablet: this strip replaces the old side menu */}
      <nav className="dash-tabs" aria-label="Account">
        {TABS.map(([k, label, icon]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined}>
            <Icon n={icon} size={17} /><span>{label}</span>
            {k === 'orders' && orders.length > 0 && <em>{orders.length}</em>}
            {k === 'wishlist' && wishlist.length > 0 && <em>{wishlist.length}</em>}
          </button>
        ))}
        <button className="out" onClick={logout} aria-label="Log out" title="Log out"><Icon n="logout" size={19} /></button>
      </nav>

      <section className="dash-main">
        {tab === 'overview' && (
          <>
            <div className="dash-hello"><div><span className="dash-eyebrow">My account</span><h1>Welcome back, <em>{first}</em></h1><p>Track your orders, saved favourites and details, all in one place.</p></div><Link to="/collections/all" className="btn">Continue shopping</Link></div>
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
              : <EmptyWishlist />}
          </>
        )}

        {tab === 'profile' && (
          <>
            <div className="dash-hello"><div><h1>Profile</h1><p>Your account details.</p></div></div>
            <ProfileCard />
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
        : <EmptyWishlist />}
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
