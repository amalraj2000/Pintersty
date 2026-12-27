import EmptyWishlist from '../components/EmptyWishlist.jsx'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import AuthForm from '../components/AuthForm.jsx'
import { api } from '../api.js'
import { fetchAddrs } from '../data/addresses.js'
import { rules, cleanPhone } from '../data/validate.js'
import { products, byId, money, giftsEarned, deliveryLeft } from '../data/products.js'
import { useOrderAlerts, alertAgo } from '../data/orderAlerts.js'
import { NOTIFICATIONS } from '../featureFlags.js'

const STEPS = ['Order placed', 'Packed', 'Shipped', 'Delivered']
const stepOf = (status) => ({ Processing: 0, Packed: 1, Shipped: 2, Delivered: 3 }[status] ?? 0)
const eta = (iso) => new Date(new Date(iso).getTime() + 5 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// how the order was paid, for the customer: label + colour class (+ refunded amount when there is one)
export function payInfo(o) {
  if (o.payment === 'cod') return { label: 'Cash on delivery', cls: 'cod' }
  const ref = Number(o.refunded || 0)
  if (o.payStatus === 'refunded' || (ref > 0 && ref >= o.total - 0.001)) return { label: `Refunded ${money(ref || o.total)}`, cls: 'refunded' }
  if (ref > 0) return { label: `Paid online · ${money(ref)} refunded`, cls: 'part' }
  if (o.payStatus === 'pending') return { label: 'Awaiting payment', cls: 'pending' }
  return { label: 'Paid online', cls: 'paid' }
}

export function Timeline({ status }) {
  const at = stepOf(status)
  return (
    <ol className="tl">{STEPS.map((s, i) => <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''}><i>{i < at ? <Icon n="check" size={13} sw={2.5} /> : i + 1}</i><span>{s}</span></li>)}</ol>
  )
}

function ReviewBox({ o, item, onDone }) {
  const { reviewItem } = useStore()
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return setErr('Please write a few words.')
    setBusy(true); setErr('')
    try { await reviewItem(o.id, item.id, rating, text.trim()); onDone(true) } catch (x) { setErr(x.message || 'Could not send your review.'); setBusy(false) }
  }
  return (
    <form className="rv-form" onSubmit={submit}>
      <div className="rv-stars" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>★</button>)}
      </div>
      <textarea rows={3} maxLength={1000} value={text} onChange={(e) => { setText(e.target.value); setErr('') }} placeholder="How did you like it?" />
      {err && <p className="error">{err}</p>}
      <div className="rv-act"><button type="button" className="btn ghost sm" onClick={() => onDone(false)} disabled={busy}>Cancel</button><button className="btn sm" disabled={busy}>{busy ? 'Sending…' : 'Submit review'}</button></div>
    </form>
  )
}

export function OrderCard({ o, track }) {
  const [rvFor, setRvFor] = useState(null)
  const [thanks, setThanks] = useState(false)
  const [copiedTrk, setCopiedTrk] = useState(false)
  const copyTrk = async () => {
    const t = String(o.tracking?.number || '')
    try { await navigator.clipboard.writeText(t) } catch { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch { /* ignore */ } ta.remove() }
    setCopiedTrk(true); setTimeout(() => setCopiedTrk(false), 1800)
  }
  const canReview = !track && o.status === 'Delivered'
  const items = o.items.map((i) => ({ ...i, p: byId(i.id) }))
  return (
    <div className="ocard">
      <div className="oc-top">
        <div><b>Order #{o.id}</b><small>{new Date(o.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
        <span className={`pill st-${o.status.toLowerCase()}`}>{o.status}</span>
      </div>
      <div className="oc-pay"><span className={`pay-pill ${payInfo(o).cls}`}>{payInfo(o).label}</span></div>
      {o.status !== 'Cancelled' && <Timeline status={o.status} />}
      {(o.giftWrap || o.customer?.giftWrap) && <div className="oc-gift"><Icon n="gift" size={18} sw={1.9} /><span><b>Gift wrapped 🎀</b></span></div>}
      {giftsEarned(o) > 0 && <div className="oc-gift"><Icon n="gift" size={18} sw={1.9} /><span><b>{giftsEarned(o)} free gift{giftsEarned(o) > 1 ? 's' : ''} included 🎁</b><small>Your order value earned {giftsEarned(o)} free gift{giftsEarned(o) > 1 ? 's' : ''}, packed with your parcel.</small></span></div>}
      {!track && (o.gifts || o.customer?.giftPicks || []).length > 0 && (
        <div className="oc-gifts" aria-label="Your free gifts">
          {(o.gifts || o.customer.giftPicks).map((g) => (
            <div className="oc-gpick" key={g.id}>
              <span className="oc-gimg"><img src={`/api/media/g/${g.id}${g.v ? `?v=${g.v}` : ''}`} alt="" loading="lazy" onError={(e) => { e.currentTarget.replaceWith(document.createTextNode('🎁')) }} /></span>
              <span className="oc-gname"><small>Your free gift</small><b>{g.name}</b></span>
            </div>
          ))}
        </div>
      )}
      {(o.tracking?.courier || o.tracking?.number || o.tracking?.note) && (
        <div className="oc-track">
          <div className="oct-head"><span className="oct-ic"><Icon n="truck" size={18} sw={1.9} /></span><b>Shipment details</b></div>
          <div className="oct-grid">
            {o.tracking.courier && <div className="oct-cell"><small>Courier partner</small><strong>{o.tracking.courier}</strong></div>}
            {o.tracking.number && (
              <div className="oct-cell">
                <small>Tracking number</small>
                <span className="oct-num">
                  <strong>{o.tracking.number}</strong>
                  <button type="button" className={`oct-copy${copiedTrk ? ' ok' : ''}`} onClick={copyTrk} aria-label="Copy tracking number">
                    {copiedTrk
                      ? <><Icon n="check" size={14} sw={2.4} /> Copied</>
                      : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5" /><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" /></svg> Copy</>}
                  </button>
                </span>
              </div>
            )}
          </div>
          {o.tracking.note && <div className="oct-note"><small>Note from us</small><p>{o.tracking.note}</p></div>}
        </div>
      )}
      <div className="oc-items">
        {items.map((i) => (
          <div className="oc-itemwrap" key={i.id + (i.color || "")}>
            <div className="oc-item">{i.p && <div className="oc-thumb"><Art p={i.p} /></div>}<div><span>{i.name}{i.color ? ` · ${i.color}` : ''}</span><small>Qty {i.qty} · {money(i.price)}</small></div>
              {canReview && ((o.reviewed || []).includes(Number(i.id))
                ? <span className="rv-done"><Icon n="check" size={14} sw={2.4} /> Reviewed</span>
                : rvFor !== i.id && <button type="button" className="rv-btn" onClick={() => setRvFor(i.id)}><Icon n="star" size={14} /> Write a review</button>)}
            </div>
            {rvFor === i.id && <ReviewBox o={o} item={i} onDone={(ok) => { if (ok) setThanks(true); setRvFor(null) }} />}
          </div>
        ))}
      </div>
      {thanks && <p className="rv-thanks"><Icon n="check" size={15} sw={2.4} /> Thanks! Your review will appear once approved.</p>}
      <div className="oc-foot"><span>{o.status === 'Delivered' ? <b>Delivered</b> : o.status === 'Cancelled' ? <b>Cancelled</b> : (() => { const d = deliveryLeft(o.date); return d ? <><b>{d.text}</b> · by {d.by}</> : <>Arriving soon</> })()}</span><span>Total <b className="pr">{money(o.total)}</b></span></div>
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

const TABS = [['overview', 'Overview', 'home'], ['orders', 'My orders', 'package'], ['wishlist', 'Wishlist', 'heart'], ...(NOTIFICATIONS ? [['notifications', 'Notifications', 'bell']] : []), ['profile', 'Profile', 'user']]
function useMedia(q) {
  const [m, setM] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches)
  useEffect(() => { const mq = matchMedia(q), on = () => setM(mq.matches); on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on) }, [q])
  return m
}
const fmtDate = (iso, long) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: long ? 'numeric' : undefined })

function OrderRow({ o, detail }) {
  const items = o.items.map((i) => ({ ...i, p: byId(i.id) }))
  const Wrap = detail ? Link : 'div'
  return (
    <Wrap className={`dash-order${detail ? ' is-link' : ''}`} {...(detail ? { to: `/account/orders/${encodeURIComponent(o.id)}` } : {})}>
      <div className="do-thumbs">{items.slice(0, 3).map((i) => <span key={i.id}>{i.p && <Art p={i.p} />}</span>)}{items.length > 3 && <em>+{items.length - 3}</em>}</div>
      <div className="do-main"><b>Order #{o.id}</b><small>{fmtDate(o.date, true)} · {items.reduce((n, i) => n + i.qty, 0)} item{items.reduce((n, i) => n + i.qty, 0) > 1 ? 's' : ''} · <span className={`pay-txt ${payInfo(o).cls}`}>{payInfo(o).label}</span></small></div>
      <span className={`pill st-${o.status.toLowerCase()}`}>{o.status}</span>
      <b className="do-total pr">{money(o.total)}</b>
      {detail ? <span className="do-link" aria-hidden="true"><Icon n="chevR" size={16} sw={2.2} /></span> : null}
    </Wrap>
  )
}

function squarePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) return reject(new Error('Please choose an image.'))
    const r = new FileReader()
    r.onerror = () => reject(new Error('Could not read that photo.'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Could not open that photo.'))
      im.onload = () => {
        const S = 256, side = Math.min(im.width, im.height)
        const c = document.createElement('canvas'); c.width = c.height = S
        c.getContext('2d').drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, S, S)
        let out = c.toDataURL('image/webp', 0.8)
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.8)
        resolve(out)
      }
      im.src = r.result
    }
    r.readAsDataURL(file)
  })
}

function PhotoPicker({ editable }) {
  const { user, setPhoto } = useStore()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (file) => {
    if (!file) return
    setBusy(true); setErr('')
    try { await setPhoto(await squarePhoto(file)) } catch (x) { setErr(x.message || 'Could not save the photo.') }
    setBusy(false)
  }
  const remove = async () => { setBusy(true); setErr(''); try { await setPhoto('') } catch (x) { setErr(x.message) } setBusy(false) }
  const face = user.photo ? <img src={user.photo} alt="Your profile photo" /> : <span>{(user.name || '?').trim()[0]?.toUpperCase()}</span>
  if (!editable) return <div className="pf-photo"><div className="pf-av" aria-hidden="true">{face}</div></div>
  return (
    <div className="pf-photo">
      <label className={`pf-av${busy ? ' busy' : ''}`} title="Change photo">
        {face}
        <i className="pf-cam" aria-hidden="true"><Icon n="edit" size={13} /></i>
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {user.photo && !busy && <button type="button" className="pf-rm" onClick={remove}>Remove</button>}
      {err && <small className="error">{err}</small>}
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
          <div className="pf-id"><PhotoPicker editable={edit} /><div><h2>Your details</h2><small>{user.email}</small></div></div>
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
      <AddressesCard />
    </div>
  )
}

const blankAddr = { name: '', phone: '', address: '', city: '', pincode: '' }
function AddressesCard() {
  const { user } = useStore()
  const [list, setList] = useState(null)
  const [f, setF] = useState(null)        // address being added/edited (null = closed)
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [del, setDel] = useState(null)
  const load = () => fetchAddrs(user.email).then((l) => setList(l)).catch(() => setList([]))
  useEffect(() => { load() }, [])
  const set = (k, v) => { setF((x) => ({ ...x, [k]: k === 'phone' ? v.replace(/[^\d+\s-]/g, '') : k === 'pincode' ? v.replace(/\D/g, '').slice(0, 6) : v })); setErr((e) => ({ ...e, [k]: '' })) }
  const save = async (e) => {
    e.preventDefault()
    const er = {}
    for (const k of ['name', 'phone', 'address', 'city', 'pincode']) { const m = rules[k](f[k]); if (m) er[k] = m }
    if (Object.keys(er).length) return setErr(er)
    setBusy(true); setMsg('')
    try {
      const body = { name: f.name, phone: cleanPhone(f.phone), address: f.address, city: f.city, pincode: f.pincode }
      if (f.id) await api(`/api/customer/addresses/${f.id}`, { method: 'PATCH', customer: true, body })
      else await api('/api/customer/addresses', { method: 'POST', customer: true, body })
      await load(); setF(null); setMsg(f.id ? 'Address updated' : 'Address added')
    } catch (x) { setErr(x.fields || {}); if (!x.fields) setMsg(x.message || 'Could not save the address.') }
    setBusy(false)
  }
  const makeDefault = async (a) => { try { await api(`/api/customer/addresses/${a.id}`, { method: 'PATCH', customer: true, body: { isDefault: true } }); await load(); setMsg('Default address changed') } catch (x) { setMsg(x.message || 'Could not update.') } }
  const remove = async () => { setBusy(true); try { await api(`/api/customer/addresses/${del.id}`, { method: 'DELETE', customer: true }); await load(); setMsg('Address removed') } catch (x) { setMsg(x.message || 'Could not remove.') } setBusy(false); setDel(null) }
  const openNew = () => { setErr({}); setMsg(''); setF({ ...blankAddr, name: user.name || '', phone: user.phone || '' }) }
  return (
    <div className="pf-card pf-addrs">
      <div className="pf-top">
        <h2>Saved addresses</h2>
        {!f && (list?.length || 0) < 10 && <button type="button" className="btn sm ghost pf-edit" onClick={openNew}><Icon n="plus" size={15} /> Add address</button>}
      </div>
      {msg && !f && <p className="pf-msg" role="status"><Icon n="check" size={16} sw={2.4} /> {msg}</p>}
      {f && (
        <form className="pf-form adr-form" onSubmit={save} noValidate>
          <label className="pf-f">Full name<input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={60} autoComplete="name" aria-invalid={!!err.name} />{err.name && <span className="fld-err">{err.name}</span>}</label>
          <label className="pf-f">Mobile number<input value={f.phone} onChange={(e) => set('phone', e.target.value)} inputMode="numeric" maxLength={16} autoComplete="tel" aria-invalid={!!err.phone} />{err.phone && <span className="fld-err">{err.phone}</span>}</label>
          <label className="pf-f adr-wide">Address<textarea rows={2} value={f.address} onChange={(e) => set('address', e.target.value)} maxLength={200} placeholder="House no., street, area" autoComplete="street-address" aria-invalid={!!err.address} />{err.address && <span className="fld-err">{err.address}</span>}</label>
          <label className="pf-f">City<input value={f.city} onChange={(e) => set('city', e.target.value)} maxLength={60} autoComplete="address-level2" aria-invalid={!!err.city} />{err.city && <span className="fld-err">{err.city}</span>}</label>
          <label className="pf-f">Pincode<input value={f.pincode} onChange={(e) => set('pincode', e.target.value)} inputMode="numeric" maxLength={6} autoComplete="postal-code" aria-invalid={!!err.pincode} />{err.pincode && <span className="fld-err">{err.pincode}</span>}</label>
          {msg && <p className="error adr-wide">{msg}</p>}
          <div className="pf-acts adr-wide"><button type="button" className="btn ghost" onClick={() => setF(null)} disabled={busy}>Cancel</button><button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : f.id ? 'Save address' : 'Add address'}</button></div>
        </form>
      )}
      {list === null ? <p className="muted">Loading…</p>
        : !list.length && !f ? <div className="adr-empty"><Icon n="home" size={34} /><p>No saved addresses yet. Add one for faster checkout.</p></div>
        : <ul className="adr-list">{list.map((a) => (
            <li key={a.id} className="adr-item">
              <div className="adr-body">
                <b>{a.name}{a.isDefault && <span className="adr-tag">Default</span>}</b>
                <span>{a.address}, {a.city} - {a.pincode}</span>
                <small>{a.phone}</small>
              </div>
              <div className="adr-acts">
                <button type="button" onClick={() => { setErr({}); setMsg(''); setF({ ...a }) }}><Icon n="edit" size={14} /> Edit</button>
                {!a.isDefault && <button type="button" onClick={() => makeDefault(a)}><Icon n="check" size={14} sw={2.4} /> Make default</button>}
                <button type="button" className="danger" onClick={() => setDel(a)}><Icon n="trash" size={14} /> Remove</button>
              </div>
            </li>
          ))}</ul>}
      {del && (
        <div className="lo-back" onMouseDown={(e) => e.target === e.currentTarget && !busy && setDel(null)}>
          <div className="lo-box" role="alertdialog" aria-modal="true">
            <h3>Remove this address?</h3>
            <p>{del.address}, {del.city} - {del.pincode}</p>
            <div className="lo-act"><button type="button" className="lo-no" onClick={() => setDel(null)} disabled={busy}>Cancel</button><button type="button" className="lo-yes" onClick={remove} disabled={busy}>{busy ? 'Removing…' : 'Remove'}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

export function Account() {
  const { user, logout, orders, wishlist, count, openDrawer } = useStore()
  const [params, setParams] = useSearchParams()
  if (!user) return <Navigate to="/" replace />
  const wide = useMedia('(min-width:768px)')
  const raw = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview'
  // phones get the account hub as the landing page; tablet/desktop land on My orders
  const tab = raw === 'overview' && wide ? 'orders' : raw
  const go = (k) => setParams(k === 'overview' ? {} : { tab: k })
  const alerts = useOrderAlerts(NOTIFICATIONS ? user.email : null)
  const saved = products.filter((p) => wishlist.includes(p.id))
  const first = user.name.trim().split(' ')[0]

  return (
    <div className="container section dash">
      {/* desktop: the account tabs live in the header; phone/tablet: this strip replaces the old side menu */}
      <nav className="dash-tabs" aria-label="Account">
        {TABS.map(([k, label, icon]) => (
          <button key={k} className={`${tab === k ? 'on' : ''}${k === 'overview' ? ' tab-ov' : ''}`} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined}>
            <Icon n={icon} size={17} /><span>{label}</span>
            {k === 'orders' && orders.length > 0 && <em>{orders.length}</em>}
            {k === 'wishlist' && wishlist.length > 0 && <em>{wishlist.length}</em>}
            {k === 'notifications' && alerts.unread > 0 && <em>{alerts.unread}</em>}
          </button>
        ))}
        <button className="out" onClick={logout} aria-label="Log out" title="Log out"><Icon n="logout" size={19} /></button>
      </nav>

      <section className="dash-main">
        {tab === 'overview' && (
          <>
            {/* phones only (CSS): app-style account hub */}
            <div className="acct-hub">
              <div className="ah-top"><h1>Hey, <em>{first}</em></h1><button className="ah-help" onClick={logout}><Icon n="logout" size={18} />Log out</button></div>
              <div className="ah-tiles">
                <button className="ah-tile" onClick={() => go('profile')}><Icon n="user" size={24} /><span>Profile</span></button>
                <button className="ah-tile" onClick={() => go('orders')}><Icon n="package" size={24} /><span>My Orders</span>{orders.length > 0 && <i>{orders.length}</i>}</button>
                {NOTIFICATIONS && <button className="ah-tile" onClick={() => go('notifications')}><Icon n="bell" size={24} /><span>Notifications</span>{alerts.unread > 0 && <i>{alerts.unread}</i>}</button>}
                <button className="ah-tile" onClick={() => go('wishlist')}><Icon n="heart" size={24} /><span>Wishlist</span>{wishlist.length > 0 && <i>{wishlist.length}</i>}</button>
                <button className="ah-tile" onClick={openDrawer}><Icon n="bag" size={24} /><span>Cart</span>{count > 0 && <i>{count}</i>}</button>
              </div>
            </div>
            <div className="dash-hello"><div><span className="dash-eyebrow">My account</span><h1>Welcome back, <em>{first}</em></h1><p>Track your orders, saved favourites and details, all in one place.</p></div><Link to="/collections/all" className="btn">Continue shopping</Link></div>
            <div className="dash-card ov-recent">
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
              : <div className="dash-card ord-list">{orders.map((o) => <OrderRow key={o.id} o={o} detail />)}</div>}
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

        {tab === 'notifications' && (
          <>
            <div className="dash-hello"><div><h1>Notifications</h1><p>Updates when the status of your orders changes.</p></div>
              {alerts.list.length > 0 && <div className="nf-act"><button className="btn ghost sm" disabled={!alerts.unread} onClick={alerts.markAllRead}>Mark all read</button><button className="btn ghost sm" onClick={alerts.clearAll}>Clear</button></div>}
            </div>
            <div className="dash-card nf-list">
              {alerts.list.length === 0
                ? <div className="dash-empty"><Icon n="bell" size={40} /><h3>No updates yet</h3><p>We'll let you know here when your order is packed, shipped or delivered.</p></div>
                : alerts.list.map((n) => (
                  <Link key={n.key} to={`/account/orders/${encodeURIComponent(n.orderId)}`} className={`nf-item${n.at > alerts.seen ? ' new' : ''}`}>
                    <span className={`nf-ic st-${String(n.status).toLowerCase()}`}><Icon n={n.status === 'Delivered' ? 'check' : n.status === 'Shipped' ? 'truck' : 'package'} size={18} sw={2} /></span>
                    <span className="nf-body"><b>Order #{n.orderId}{n.status ? ` · ${n.status}` : ''}</b><small>{n.text}</small></span>
                    <time>{alertAgo(n.at)}</time>
                  </Link>
                ))}
            </div>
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

export function OrderDetail() {
  const { id } = useParams()
  const { user, orders, openAuth } = useStore()
  const saved = orders.find((x) => String(x.id) === id)
  // the admin may have added courier / tracking number / a note since the order list was last loaded: fetch the latest when this page opens
  const [live, setLive] = useState(null)
  useEffect(() => {
    if (!user) return
    let dead = false
    api('/api/orders/lookup', { method: 'POST', body: { ids: [id] } }).then((r) => { const x = r.orders?.[0]; if (!dead && x) setLive(x) }).catch(() => {})
    return () => { dead = true }
  }, [id, user])
  // opened from the "View your order" link in the confirmation e-mail with no session: ask them to log in, then they land right here
  useEffect(() => { if (!user) openAuth('login') }, [user]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) {
    return (
      <div className="container section narrow">
        <div className="empty small"><Icon n="package" size={38} /><h3>Log in to see your order</h3><p>Order #{id} is saved to your account. Log in to view it and track your parcel.</p><button type="button" className="btn" onClick={() => openAuth('login')}>Log in</button></div>
      </div>
    )
  }
  const o = saved && live ? { ...saved, status: live.status, tracking: live.tracking, payStatus: live.payStatus, refunded: live.refunded } : saved
  return (
    <div className="container section narrow">
      <Link to="/account?tab=orders" className="od-back"><Icon n="chevR" size={16} sw={2.2} /> My orders</Link>
      {o ? <OrderCard o={o} /> : <div className="empty small"><Icon n="search" size={38} /><h3>Order not found</h3><p>It may belong to a different account.</p><Link to="/account?tab=orders" className="btn">Back to my orders</Link></div>}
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
      <div className="dash-hello track-hello"><div><span className="dash-eyebrow">Order tracking</span><h1>Track your <em>order</em></h1><p>Enter your order number to see where your parcel is.</p></div></div>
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
