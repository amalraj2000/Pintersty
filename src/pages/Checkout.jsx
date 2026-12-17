import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { money, FREE_SHIP, SHIP_FEE, settings } from '../data/products.js'

const STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal']
const shipFee = (sub) => (sub >= FREE_SHIP ? 0 : SHIP_FEE)

function Field({ label, children, icon }) {
  return <label className="cf">{children}{icon && <span className="cf-i">{icon}</span>}</label>
}

function PaySheet({ total, onClose, onPay }) {
  const [sel, setSel] = useState('upi')
  const rec = [['upi', '📲', 'UPI – scan & pay'], ['upiid', '🆔', 'UPI ID'], ['wallet', '👛', 'Wallets']]
  return (
    <div className="paysheet">
      <div className="ps-h"><button onClick={onClose} aria-label="Back"><Icon n="chevR" size={22} sw={2.2} style={{ transform: 'scaleX(-1)' }} /></button><span className="ps-logo">P</span><div><b>Pintersty</b><small>Demo secure checkout</small></div></div>
      <div className="ps-bar">🛍️ Demo mode — no real payment is taken</div>
      <div className="ps-body">
        <h2>Payment Options</h2>
        <h4>Available Offers</h4>
        <div className="ps-offers"><span>🎁 Use code CUTE10 for 10% off</span></div>
        <h4>Recommended</h4>
        <div className="ps-list">{rec.map(([k, e, t]) => <button key={k} className={sel === k ? 'on' : ''} onClick={() => setSel(k)}><span>{e}</span>{t}<Icon n="chevR" size={16} /></button>)}</div>
        <h4>All Payment Options</h4>
        <div className="ps-list">{[['card', '💳', 'Cards'], ['nb', '🏦', 'Netbanking'], ['cod', '💵', 'Cash on delivery']].map(([k, e, t]) => <button key={k} className={sel === k ? 'on' : ''} onClick={() => setSel(k)}><span>{e}</span>{t}<Icon n="chevR" size={16} /></button>)}</div>
        <p className="ps-note">By proceeding, I agree to the Terms &amp; Privacy Notice.</p>
      </div>
      <div className="ps-f"><div><b>{money(total).replace('Rs. ', '₹').replace('.00', '')}</b><small>View Details</small></div><button onClick={() => onPay(sel)}>Continue</button></div>
    </div>
  )
}

export default function Checkout() {
  const { lines, subtotal, user, placeOrder, count } = useStore()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [billing, setBilling] = useState('same')
  const [pay, setPay] = useState('online')
  const [addr, setAddr] = useState({})
  const [sheet, setSheet] = useState(false)
  const [done, setDone] = useState(null)
  const disc = applied ? Math.round(subtotal * 0.1) : 0
  const ship = shipFee(subtotal)
  const total = subtotal - disc + ship
  const filled = addr.address && addr.pin && addr.city
  const form = useMemo(() => ({ onChange: (e) => setAddr((a) => ({ ...a, [e.target.name]: e.target.value })) }), [])

  if (done) return (
    <div className="co-done2">
      <div className="confetti" aria-hidden>{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.18}s`, background: ['#ff4d94', '#ffc933', '#7ad0ff', '#7ed957', '#b57bff'][i % 5] }} />)}</div>
      <div className="done-card">
        <Logo />
        <div className="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="m15 27 8 8 15-17" /></svg></div>
        <h1>Order confirmed!</h1>
        <p className="d-sub">Thank you for shopping with Pintersty 💗<br />A confirmation will be sent to <b>{addr.email || 'your email'}</b>.</p>
        <div className="d-box">
          <div><span>Order number</span><b>#{done.id}</b></div>
          <div><span>Payment</span><b>{done.payment === 'cod' ? 'Cash on delivery' : 'Paid online'}</b></div>
          <div><span>Total</span><b>{money(done.total)}</b></div>
          <div><span>Arriving by</span><b>{new Date(Date.now() + 5 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</b></div>
        </div>
        <div className="d-items">{done.items.map((i) => <span key={i.id}>{i.name} × {i.qty}</span>)}</div>
        <p className="muted"><small>Demo store — no payment was taken.</small></p>
        <div className="d-btns"><Link to="/track-order" className="btn">Track order</Link><Link to="/" className="btn ghost">Continue shopping</Link></div>
      </div>
    </div>
  )
  if (!lines.length) return <div className="co-done"><Logo /><h1>Your cart is empty</h1><Link to="/collections/all" className="btn">Go shopping</Link></div>

  const submit = (e) => { e.preventDefault(); if (pay === 'cod') finish('cod'); else setSheet(true) }
  const finish = async (method) => {
    setSheet(false)
    try { setDone(await placeOrder({ customer: addr, payment: method, code: applied ? 'CUTE10' : '' })) } catch (err) { alert(err.message || 'Could not place your order. Please try again.') }
  }

  const Summary = () => (
    <div className="co-sum-body">
      {lines.map(({ product: p, qty }) => (
        <div className="co-line" key={p.id}><div className="co-thumb"><Art p={p} /><i>{qty}</i></div><span>{p.name}</span><b>{money(p.price * qty)}</b></div>
      ))}
      <div className="co-disc">
        {showCode || applied ? <form onSubmit={(e) => { e.preventDefault(); if (code.trim().toUpperCase() === 'CUTE10') setApplied(true) }}><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code (try CUTE10)" /><button className="btn small">Apply</button></form> : <button type="button" className="adddisc" onClick={() => setShowCode(true)}><span>🏷️</span> Add discount</button>}
        {applied && <p className="ok">CUTE10 applied — you saved {money(disc)}</p>}
      </div>
      <div className="co-row"><span>Subtotal · {count} item{count > 1 ? 's' : ''}</span><b>{money(subtotal)}</b></div>
      {applied && <div className="co-row"><span>Discount</span><b>−{money(disc)}</b></div>}
      <div className="co-row"><span>Shipping</span><b>{filled ? (ship ? money(ship) : 'Free') : <small>Enter shipping address</small>}</b></div>
      <div className="co-row total"><span>Total</span><b><em>INR</em> {money(total).replace('Rs. ', '₹')}</b></div>
    </div>
  )

  return (
    <div className="co">
      <div className="co-top"><Logo /></div>
      <button type="button" className="co-toggle" onClick={() => setOpen(!open)}><span>Order summary <Icon n="chevD" size={16} style={{ transform: open ? 'rotate(180deg)' : 'none' }} /></span><b>{money(total).replace('Rs. ', '₹')}</b></button>
      {open && <div className="co-mobsum"><Summary /></div>}
      <div className="co-grid">
        <form className="co-form" onSubmit={submit} onChange={form.onChange}>
          <h2>Contact</h2>
          <Field icon={<Icon n="eye" size={0} />}><input name="email" type="email" required placeholder="Email" defaultValue={user?.email || ''} /></Field>
          <label className="chk2"><input type="checkbox" defaultChecked /> Email me with news and offers</label>
          <h2>Delivery</h2>
          <label className="cf sel"><small>Country/Region</small><select name="country" defaultValue="India"><option>India</option></select><Icon n="chevD" size={16} /></label>
          <div className="cf-two"><Field><input name="first" required placeholder="First name" defaultValue={user?.name?.split(' ')[0] || ''} /></Field><Field><input name="last" placeholder="Last name" /></Field></div>
          <Field icon={<Icon n="search" size={18} />}><input name="address" required placeholder="Address" /></Field>
          <Field><input name="apt" placeholder="Apartment, suite, etc. (optional)" /></Field>
          <div className="cf-two"><Field><input name="city" required placeholder="City" /></Field>
            <label className="cf sel"><small>State</small><select name="state" defaultValue="Kerala">{STATES.map((s) => <option key={s}>{s}</option>)}</select><Icon n="chevD" size={16} /></label></div>
          <Field><input name="pin" required pattern="\d{6}" inputMode="numeric" placeholder="PIN code" /></Field>
          <Field icon="?"><input name="phone" required inputMode="tel" placeholder="Phone" /></Field>
          <label className="chk2"><input type="checkbox" /> Save this information for next time</label>

          <h3>Shipping method</h3>
          {filled ? <div className="ship-ok"><span><input type="radio" checked readOnly /> Standard delivery (3–8 working days)</span><b>{ship ? money(ship) : 'Free'}</b></div> : <div className="ship-ph">Enter your shipping address to view available shipping methods.</div>}

          <h2>Payment</h2>
          <p className="muted sm">All transactions are secure and encrypted.</p>
          <div className="paybox">
            <label className={`pb-h ${pay === 'online' ? 'on' : ''}`}><input type="radio" checked={pay === 'online'} onChange={() => setPay('online')} /><span>Secure online payment (UPI, Card, Netbanking)</span><span className="chips"><i className="upi">UPI</i><i className="visa">VISA</i><i className="mc"><u /><u /></i><i className="more">+11</i></span></label>
            {pay === 'online' && <div className="pb-b">You'll be shown the payment options to complete your purchase</div>}
            {settings.codEnabled && <label className={`pb-h ${pay === 'cod' ? 'on' : ''}`}><input type="radio" checked={pay === 'cod'} onChange={() => setPay('cod')} /><span>Cash on delivery (COD)</span></label>}
          </div>

          <h3>Billing address</h3>
          <div className="paybox">
            <label className={`pb-h ${billing === 'same' ? 'on' : ''}`}><input type="radio" checked={billing === 'same'} onChange={() => setBilling('same')} /><b>Same as shipping address</b></label>
            <label className={`pb-h ${billing === 'diff' ? 'on' : ''}`}><input type="radio" checked={billing === 'diff'} onChange={() => setBilling('diff')} /><b>Use a different billing address</b></label>
          </div>
          {billing === 'diff' && <Field><input placeholder="Billing address" required /></Field>}

          <div className="co-mobtotal"><div className="co-thumb"><Art p={lines[0].product} /></div><div><b>Total</b><small>{count} item{count > 1 ? 's' : ''}</small></div><span><em>INR</em> <b>{money(total).replace('Rs. ', '₹')}</b></span></div>
          <button className="paynow">Pay now</button>
          <p className="co-links"><Link to="/policies/terms">Terms and policies</Link></p>
        </form>
        <aside className="co-side"><Summary /></aside>
      </div>
      {sheet && <PaySheet total={total} onClose={() => setSheet(false)} onPay={finish} />}
    </div>
  )
}
