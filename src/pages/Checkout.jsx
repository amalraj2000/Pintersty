import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icons.jsx'
import Logo from '../components/Logo.jsx'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { FREE_SHIP, SHIP_FEE, deliveryDays, money, settings /* FREE GIFT OFF: , giftCount, giftBase */ } from '../data/products.js'
import GiftOffer from '../components/GiftOffer.jsx'
import { rules, validateCheckout } from '../data/validate.js'
import { api } from '../api.js'
// import { peekGifts, prefetchGifts } from '../data/freeGifts.js'
import { cachedAddrs, fetchAddrs } from '../data/addresses.js'

// Razorpay's checkout script is only fetched when someone actually pays online
let rzpScript
const loadRazorpay = () => (window.Razorpay ? Promise.resolve() : (rzpScript ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok
  s.onerror = () => { rzpScript = null; no(new Error('Could not load the payment window. Check your connection and try again.')) }
  document.head.appendChild(s)
})))

// numbers that roll up/down to their new value instead of jumping
function Roll({ value, prefix = '' }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); from.current = value; return }
    const a = from.current, b = value, t0 = performance.now()
    let raf
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3)
      setShown(Math.round(a + (b - a) * e))
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = b
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); from.current = b }
  }, [value])
  return <>{prefix}{money(shown)}</>
}

export default function Checkout() {
  const { lines, subtotal, placeOrder, confirmOnline, abandonOnline, user, openAuth } = useStore()
  const [onlineOn, setOnlineOn] = useState(false)
  useEffect(() => { api('/api/payments/config').then((r) => { setOnlineOn(!!r.online); if (r.online) loadRazorpay().catch(() => {}) }).catch(() => {}) }, []) // warm the Razorpay script up front so the window opens instantly
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [placed, setPlaced] = useState(null)
  // const [giftList, setGiftList] = useState(peekGifts) // free gifts the admin offers (shown at once from the saved copy, then refreshed)
  // const [giftOpen, setGiftOpen] = useState(true) // the gift section can be folded away and opened again
  // const [gifts, setGifts] = useState([]) // ids of the free gifts the customer picked
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [giftWrap, setGiftWrap] = useState(false) // wrap the parcel as a gift (free)
  const [errs, setErrs] = useState({})
  const formRef = useRef(null)
  const idemRef = useRef(null) // one key per checkout attempt, so a double-click or retry can never create two orders
  // saved delivery addresses (logged-in customers): sel = a saved address id, or 'new'
  const warm = user ? cachedAddrs(user.email) : null // last known list: shown instantly, refreshed below
  const [addrs, setAddrs] = useState(warm || [])
  const [sel, setSel] = useState(warm?.length ? warm[0].id : 'new')
  const touched = useRef(false) // the customer chose 'Add a new address' themselves
  const [editing, setEditing] = useState(false)
  const [loadingAddrs, setLoadingAddrs] = useState(!!user && !warm)
  useEffect(() => {
    if (!user) { setAddrs([]); setSel('new'); setLoadingAddrs(false); return }
    let on = true
    fetchAddrs(user.email).then((l) => { if (!on) return; setAddrs(l); setSel((cur) => (cur === 'new' && !touched.current && l.length ? l[0].id : l.some((x) => x.id === cur) ? cur : l.length ? l[0].id : 'new')) }).catch(() => {}).finally(() => on && setLoadingAddrs(false))
    return () => { on = false }
  }, [user?.email])
  // coupons come from the admin (Coupons page); the server re-checks the code and works out the discount when the order is placed
  const [applied, setApplied] = useState(null) // { code, discount, label }
  const [applyMsg, setApplyMsg] = useState('')
  const [applying, setApplying] = useState(false)
  const discount = applied ? Math.min(applied.discount, subtotal) : 0
  const applyCode = async (silent) => {
    const c = code.trim().toUpperCase()
    if (!c) { setApplied(null); setApplyMsg(''); return }
    setApplying(true)
    try {
      const r = await api('/api/coupons/validate', { method: 'POST', body: { code: c, subtotal } })
      setApplied(r); setCode(r.code); setApplyMsg(`${r.label} applied`)
      // on phones the fixed Place-order bar covers the bottom: bring the savings banner into view above it
      setTimeout(() => document.querySelector('.saved-ribbon')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    } catch (e) {
      setApplied(null); setApplyMsg(e.message || 'That discount code is not valid.')
      if (!silent) setTimeout(() => document.querySelector('.cp-msg')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    }
    setApplying(false)
  }
  // the cart changed: re-check an applied code so the discount stays right
  useEffect(() => { if (applied) applyCode(true) }, [subtotal])
  const shipping = subtotal === 0 || subtotal >= FREE_SHIP ? 0 : SHIP_FEE
  // const giftN = giftCount(giftBase(subtotal)) // free gifts earned by this cart
  // const toggleGift = (id) => setGifts((g) => (g.includes(id) ? g.filter((x) => x !== id) : g.length < giftN ? [...g, id] : g))



  function showErrors(map, formEl) {
    setErrs(map); setError(''); setEditing(true)
    const first = ['name', 'email', 'phone', 'address', 'city', 'pincode', 'payment', 'code'].find((k) => map[k])
    const el = first && formEl?.elements?.[first]
    const target = el?.length && el[0] ? el[0] : el
    target?.focus?.({ preventScroll: true }); target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }
  // validate one field as the user leaves it, clear its error as soon as it becomes valid
  const check = (f) => (e) => { const m = rules[f](e.target.value); setErrs((x) => (m ? { ...x, [f]: m } : (({ [f]: _, ...r }) => r)(x))) }
  const live = (f) => (e) => { if (errs[f] && !rules[f](e.target.value)) setErrs(({ [f]: _, ...r }) => r) }
  const fp = (f) => ({ onBlur: check(f), onChange: live(f), 'aria-invalid': errs[f] ? 'true' : undefined, 'aria-describedby': errs[f] ? `e-${f}` : undefined, className: errs[f] ? 'bad' : undefined })
  const Err = ({ f }) => (errs[f] ? <small className="fld-err" id={`e-${f}`} role="alert">{errs[f]}</small> : null)

  // useEffect(() => { if (giftN > 0) { setGiftList(peekGifts()); if (!peekGifts().length) prefetchGifts().then((l) => setGiftList(l)) } }, [giftN > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const details = {
      customer: { name: form.get('name'), email: form.get('email'), phone: form.get('phone'), address: form.get('address'), city: form.get('city'), pincode: form.get('pincode') },
      payment: form.get('payment'),
      code: form.get('code'),
    }
    const v = validateCheckout(details)
    if (!v.ok) { showErrors(v.errors, e.currentTarget); return }
    setErrs({})
    setBusy(true)
    setError('')
    try {
      idemRef.current ||= (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, '')
      const order = await placeOrder({ idempotencyKey: idemRef.current, customer: v.customer, payment: v.payment, code: v.code, addressId: typeof sel === 'number' ? sel : null, giftWrap /* FREE GIFT OFF: , gifts: gifts.slice(0, giftN), giftPicks: giftList.filter((p) => gifts.slice(0, giftN).includes(p.id)).map((p) => ({ id: p.id, name: p.name })) */ })
      if (order.pay) {
        // online: open Razorpay; the order is confirmed only after its signed reply is verified by our server
        await loadRazorpay()
        const paid = await new Promise((resolve) => {
          const rz = new window.Razorpay({
            key: order.pay.keyId, amount: order.pay.amount, currency: order.pay.currency, order_id: order.pay.rzpOrderId,
            name: 'Pinterstey', description: `Order #${order.id}`,
            prefill: { name: v.customer.name, ...(v.customer.email ? { email: v.customer.email } : {}), contact: v.customer.phone },
            theme: { color: '#e6287c' },
            handler: (resp) => { document.body.classList.remove('rzp-open'); resolve({ resp }) },
            modal: { ondismiss: () => { document.body.classList.remove('rzp-open'); resolve({ dismissed: true }) }, escape: true, confirm_close: true, backdropclose: false },
            retry: { enabled: true, max_count: 3 },
          })
          rz.on('payment.failed', (f) => resolve({ failed: f?.error?.description || 'Payment failed' }))
          document.body.classList.add('rzp-open')
          rz.open()
        })
        if (!paid.resp) {
          await abandonOnline(order, paid.failed || 'Payment cancelled')
          idemRef.current = null // a fresh attempt makes a fresh order
          setError(paid.failed ? `Payment failed: ${paid.failed}. You were not charged. Please try again.` : 'Payment was cancelled. Your cart is safe, try again when you are ready.')
          return
        }
        // Razorpay already reported success: show "Order placed" immediately and let our server verify the signature in the background
        setPlaced(order)
        try {
          const confirmed = await confirmOnline(order, paid.resp)
          idemRef.current = null
          setPlaced(confirmed)
        } catch (err) {
          setPlaced(null)
          setError(err.message || 'We could not verify your payment. If money was deducted it will be refunded.')
          return
        }
        setTimeout(() => navigate(`/account/orders/${order.id}`, { replace: true }), 1800)
        return
      }
      idemRef.current = null
      setPlaced(order)
      setTimeout(() => navigate(`/account/orders/${order.id}`, { replace: true }), 2600)
    } catch (err) {
      if (err.fields) showErrors(err.fields, formRef.current)
      else setError(err.message || 'We couldn’t place your order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const done = placed && createPortal(
    <div className="oks" role="status" aria-live="polite">
      <div className="oks-card">
        <div className="oks-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="oks-c" cx="60" cy="60" r="52" /><path className="oks-t" d="M36 62l16 16 32-34" /></svg>
          {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--a': `${i * (360 / 14)}deg`, '--d': `${(i % 4) * 40}ms`, '--h': `${(i * 47) % 360}` }} />)}
        </div>
        <h2>Order placed!</h2>
        <p>Thank you{user?.name ? `, ${user.name.split(' ')[0]}` : ''}. Your order <b>#{placed.id}</b> is confirmed.</p>
        <span className="oks-sub">Taking you to your orders…</span>
      </div>
    </div>,
    document.body
  )

  // checking out needs an account (direct visits to /checkout too)
  if (!user && !placed) return (
    <section className="container section center">
      <h1 className="page-h">Log in to continue</h1>
      <p>Your cart is saved. Log in or sign up to place your order.</p>
      <button type="button" className="btn" onClick={() => openAuth('login')}>Log in / Sign up</button>
    </section>
  )
  if (!lines.length) return <>{done}<section className="container section center"><h1 className="page-h">Your cart is empty</h1><Link className="btn" to="/collections/all">Continue shopping</Link></section></>

  return (
    <>
    {done}
    <section className="container section">
      <div className="co-logo"><Logo size="md" /></div>
      <div className="co-head"><h1 className="page-h">Checkout</h1><Link className="co-back" to="/cart"><Icon n="chevL" size={16} sw={2.6} /> Return to cart</Link></div>
      <form className="two" onSubmit={submit} noValidate ref={formRef}>
        <div>
          <fieldset><legend>Contact and delivery</legend>
            {loadingAddrs && <div className="addr-skel" aria-hidden="true"><i /><i /></div>}
            {addrs.length > 0 && (
              <div className="addr-list" role="radiogroup" aria-label="Saved addresses">
                {addrs.map((x) => (
                  <div key={x.id} className={`addr-card${sel === x.id ? ' on' : ''}`}>
                    <button type="button" className="addr-pick" role="radio" aria-checked={sel === x.id} onClick={() => { setSel(x.id); setEditing(false); setErrs({}) }}>
                      <i className="addr-dot" aria-hidden="true" />
                      <span><b>{x.name}</b> · {x.phone}<small>{x.address}, {x.city} – {x.pincode}</small></span>
                    </button>
                    <button type="button" className="addr-edit" onClick={() => { setSel(x.id); setEditing(!(sel === x.id && editing)); setErrs({}) }}><Icon n="edit" size={15} /> {sel === x.id && editing ? 'Cancel' : 'Edit'}</button>
                  </div>
                ))}
                <button type="button" className={`addr-new${sel === 'new' ? ' on' : ''}`} onClick={() => { touched.current = true; setSel('new'); setEditing(false); setErrs({}) }}><Icon n="plus" size={16} sw={2.4} /> Add a new address</button>
              </div>
            )}
            <div className="stack" key={`${sel}-${editing}`} style={(sel !== 'new' && !editing) || loadingAddrs ? { display: 'none' } : undefined}>
              {(() => { const c = addrs.find((x) => x.id === sel); return (<>
              <label>Name<input name="name" required maxLength={60} defaultValue={c ? c.name : user?.name || ''} autoComplete="name" {...fp('name')} /><Err f="name" /></label>
              <label>Email <small style={{ fontWeight: 400, opacity: .7 }}>(optional)</small><input name="email" type="email" maxLength={120} defaultValue={user?.email || ''} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck="false" {...fp('email')} /><Err f="email" /></label>
              <label>Phone<input name="phone" type="tel" required maxLength={10} pattern="[0-9]*" placeholder="10-digit mobile number" defaultValue={c ? c.phone : ''} autoComplete="tel-national" inputMode="numeric" {...fp('phone')} onInput={(e) => { let d = e.target.value.replace(/\D/g, ''); if (d.length > 10 && d.startsWith('91')) d = d.slice(2); if (d.length > 10 && d.startsWith('0')) d = d.slice(1); e.target.value = d.slice(0, 10) }} /><Err f="phone" /></label>
              <label>Address<textarea name="address" required maxLength={250} placeholder="House no., street, area" defaultValue={c ? c.address : ''} autoComplete="street-address" rows="3" {...fp('address')} /><Err f="address" /></label>
              <div className="two-in"><label>City<input name="city" required maxLength={60} defaultValue={c ? c.city : ''} autoComplete="address-level2" {...fp('city')} /><Err f="city" /></label><label>PIN code<input name="pincode" inputMode="numeric" required maxLength={6} pattern="[0-9]*" placeholder="6 digits" defaultValue={c ? c.pincode : ''} autoComplete="postal-code" {...fp('pincode')} onInput={(e) => { e.target.value = e.target.value.replace(/\D/g, '') }} /><Err f="pincode" /></label></div>
              </>) })()}
            </div>
          </fieldset>
          <GiftOffer subtotal={subtotal} inline className="co-gift-offer" />
          {/* FREE GIFT OFF: "Choose your free gift" picker, hidden for now
          {giftN > 0 && giftList.length > 0 && (
            <fieldset className={`gift-pick${giftOpen ? ' open' : ''}`}>
              <legend>
                <button type="button" className="gp-toggle" aria-expanded={giftOpen} aria-controls="gp-body" onClick={() => setGiftOpen((o) => !o)}>
                  <span>Choose your free gift{giftN > 1 ? 's' : ''}</span>
                  <span className="gp-count">{Math.min(gifts.length, giftN)}/{giftN}</span>
                  <Icon n="chevD" size={18} sw={2.4} />
                </button>
              </legend>
              <div id="gp-body" className="gp-collapse" aria-hidden={!giftOpen} {...(giftOpen ? {} : { inert: '' })}>
              <div className="gp-inner">
              <p className="muted gp-note">You earned {giftN} free gift{giftN > 1 ? 's' : ''}. Picked <b>{Math.min(gifts.length, giftN)}</b> of {giftN}.</p>
              <div className="gp-grid">
                {giftList.map((p) => { const on = gifts.slice(0, giftN).includes(p.id); const img = p.image; return (
                  <button type="button" key={p.id} className={`gp-item${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggleGift(p.id)}>
                    <span className="gp-img">{img ? <img src={img} alt="" decoding="async" /> : <span>🎁</span>}{on && <i className="gp-tick">✓</i>}</span>
                    <span className="gp-name">{p.name}</span>
                  </button>) })}
              </div>
              </div>
              </div>
            </fieldset>
          )}
          */}
          <fieldset><legend>Gift wrapping</legend>
            <label className="radio"><input type="radio" name="giftwrap" checked={!giftWrap} onChange={() => setGiftWrap(false)} /> No, regular packaging</label>
            <label className="radio"><input type="radio" name="giftwrap" checked={giftWrap} onChange={() => setGiftWrap(true)} /> <span>Yes, wrap it as a gift 🎁 <small className="muted">Cute gift packaging, free</small></span></label>
          </fieldset>
          <fieldset><legend>Payment</legend>
            {settings.codEnabled !== false && <label className="radio"><input type="radio" name="payment" value="cod" defaultChecked /> Cash on delivery</label>}
            {onlineOn && <label className="radio"><input type="radio" name="payment" value="online" defaultChecked={settings.codEnabled === false} /> Pay online (UPI, cards, netbanking, wallets)</label>}
            {settings.codEnabled === false && !onlineOn && <p className="muted" style={{ margin: 0 }}>Online payment is loading… if it does not appear, please try again in a moment.</p>}
          </fieldset>
        </div>
        <aside className="summary"><h2>Order summary</h2>{lines.map(({ product, qty, color }) => <div className="row" key={product.id + '|' + (color || '')}><span>{product.name}{color ? ` (${color})` : ''} × {qty}</span><b className="pr">{money(product.price * qty)}</b></div>)}<div className="row"><span>Subtotal</span><b className="pr">{money(subtotal)}</b></div><div className="row"><span>Shipping</span><b className={`pr${shipping ? '' : ' free-ship'}`}>{shipping ? money(shipping) : 'Free'}</b></div>{deliveryDays() && <div className="row"><span>Delivery</span><b className="pr">{deliveryDays()}</b></div>}{discount > 0 && <div className="row disc-row" key={applied.code}><span>Discount ({applied.code})</span><b className="pr">−<Roll value={discount} /></b></div>}<div className="row total"><span>Total</span><b className="pr tot-tick" key={subtotal - discount + shipping}><Roll value={subtotal - discount + shipping} /></b></div>{discount > 0 && <div className="saved-ribbon" key={'sv' + applied.code} role="status"><span aria-hidden="true">🎉</span> You saved <b><Roll value={discount} /></b> with {applied.code}<span className="shine" aria-hidden="true" /></div>}{discount > 0 && <span className="cf-wrap" key={'cf' + applied.code} aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 70}ms`, '--h': `${(i * 53) % 360}`, '--r': `${(i * 67) % 360}deg`, '--s': `${5 + (i % 4) * 2}px` }} />)}</span>}<label>Discount code<span className="cp-row"><input name="code" value={code} maxLength={20} onChange={(e) => { setCode(e.target.value.toUpperCase()); setApplied(null); setApplyMsg(''); live('code')(e) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCode() } }} onBlur={check('code')} aria-invalid={errs.code ? 'true' : undefined} className={errs.code ? 'bad' : undefined} placeholder="Optional" autoCapitalize="characters" /><button type="button" className="btn ghost sm" onClick={() => applyCode()} disabled={applying || !code.trim()}>{applying ? 'Checking…' : applied ? 'Applied ✓' : 'Apply'}</button></span><Err f="code" />{applyMsg && <small className={`cp-msg ${applied ? 'ok pop' : 'bad shake'}`} role="status" key={applyMsg}>{applied && <span className="cp-burst" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--a': `${i * 36}deg`, '--h': `${(i * 37) % 360}` }} />)}</span>}{applyMsg}</small>}</label>{error && <p role="alert" className="error">{error}</p>}<div className="co-btns"><Link className="btn ghost co-ret" to="/cart">← Return to cart</Link><button type="button" className="co-total" onClick={() => document.querySelector('.summary h2')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><b className="tabular-nums pr">{money(subtotal - discount + shipping)}</b><span>{discount > 0 ? `${money(discount)} off · ` : ''}View price details</span></button><button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button></div></aside>
      </form>
    </section>
    </>
  )
}
