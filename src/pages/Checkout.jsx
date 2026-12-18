import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import DropSelect from '../components/DropSelect.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { money, FREE_SHIP, SHIP_FEE, settings } from '../data/products.js'

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]
const shipFee = (sub) => (sub >= FREE_SHIP ? 0 : SHIP_FEE)

function Field({ children, icon }) {
  return <label className="cf">{children}{icon && <span className="cf-i">{icon}</span>}</label>
}

function PaySheet({ total, onClose, onPay, busy }) {
  const [sel, setSel] = useState('upi')
  const rec = [['upi', '📲', 'UPI – scan & pay'], ['upiid', '🆔', 'UPI ID'], ['wallet', '👛', 'Wallets']]
  return (
    <div className="paysheet">
      <div className="ps-h">
        <button type="button" onClick={onClose} disabled={busy} aria-label="Back">
          <Icon n="chevR" size={22} sw={2.2} style={{ transform: 'scaleX(-1)' }} />
        </button>
        <span className="ps-logo">P</span>
        <div><b>Pintersty Pay</b><small>Demo secure checkout</small></div>
      </div>
      <div className="ps-bar">🛍️ Demo mode — no real payment is taken</div>
      <div className="ps-body">
        <h2>Payment Options</h2>
        <h4>Available Offers</h4>
        <div className="ps-offers"><span>🎁 Use code CUTE10 for 10% off</span></div>
        <h4>Recommended</h4>
        <div className="ps-list">
          {rec.map(([k, e, t]) => (
            <button type="button" key={k} className={sel === k ? 'on' : ''} onClick={() => setSel(k)}>
              <span>{e}</span>{t}<Icon n="chevR" size={16} />
            </button>
          ))}
        </div>
        <h4>All Payment Options</h4>
        <div className="ps-list">
          {[['card', '💳', 'Cards'], ['nb', '🏦', 'Netbanking'], ['cod', '💵', 'Cash on delivery']].map(([k, e, t]) => (
            <button type="button" key={k} className={sel === k ? 'on' : ''} onClick={() => setSel(k)}>
              <span>{e}</span>{t}<Icon n="chevR" size={16} />
            </button>
          ))}
        </div>
        <p className="ps-note">By proceeding, I agree to the Terms &amp; Privacy Notice.</p>
      </div>
      <div className="ps-f">
        <div>
          <b className="tabular-nums">{money(total).replace('Rs. ', '₹').replace('.00', '')}</b>
          <small>Order total</small>
        </div>
        <button type="button" disabled={busy} onClick={() => onPay(sel)}>
          {busy ? <><span className="btn-spin" aria-hidden="true" /> Processing…</> : 'Complete Payment'}
        </button>
      </div>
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
  const [err, setErr] = useState('')
  const [placing, setPlacing] = useState(false)

  const disc = applied ? Math.round(subtotal * 0.1) : 0
  const ship = shipFee(subtotal)
  const total = subtotal - disc + ship
  const filled = addr.address && addr.pin && addr.city
  const form = useMemo(() => ({ onChange: (e) => setAddr((a) => ({ ...a, [e.target.name]: e.target.value })) }), [])

  if (done) {
    return (
      <div className="co-done2">
        <div className="confetti" aria-hidden>
          {Array.from({ length: 26 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.18}s`, background: ['#ff4d94', '#ffc933', '#7ad0ff', '#7ed957', '#b57bff'][i % 5] }} />
          ))}
        </div>
        <div className="done-card">
          <Logo />
          <div className="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="m15 27 8 8 15-17" /></svg></div>
          <h1>Order confirmed!</h1>
          <p className="d-sub">Thank you for shopping with Pintersty 💗<br />A confirmation will be sent to <b>{addr.email || 'your email'}</b>.</p>
          <div className="d-box">
            <div><span>Order number</span><b>#{done.id}</b></div>
            <div><span>Payment</span><b>{done.payment === 'cod' ? 'Cash on delivery' : 'Paid online'}</b></div>
            <div><span>Total</span><b className="tabular-nums">{money(done.total)}</b></div>
            <div><span>Arriving by</span><b>{new Date(Date.now() + 5 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</b></div>
          </div>
          <div className="d-items">{done.items.map((i) => <span key={i.id}>{i.name} × {i.qty}</span>)}</div>
          <p className="muted"><small>Demo store — no payment was taken.</small></p>
          <div className="d-btns"><Link to="/track-order" className="btn">Track order</Link><Link to="/" className="btn ghost">Continue shopping</Link></div>
        </div>
      </div>
    )
  }

  if (!lines.length) {
    return (
      <div className="co">
        <div className="co-done">
          <Logo />
          <div className="empty">
            <span>🛍️</span>
            <h3>Your pouch is empty</h3>
            <p>Add some cute finds before checking out.</p>
            <Link to="/collections/all" className="btn">Go shopping</Link>
          </div>
        </div>
      </div>
    )
  }

  const submit = (e) => { e.preventDefault(); setErr(''); if (pay === 'cod') finish('cod'); else setSheet(true) }
  const finish = async (method) => {
    if (placing) return
    setPlacing(true)
    setErr('')
    try {
      const order = await placeOrder({ customer: addr, payment: method, code: applied ? 'CUTE10' : '' })
      setSheet(false)
      setDone(order)
    } catch (error) {
      setSheet(false)
      setErr(error.message || 'Could not place your order. Please try again.')
    } finally {
      setPlacing(false)
    }
  }

  const Summary = () => (
    <div className="co-sum-body">
      <div className="co-sum-head">
        <h3>Order Summary</h3>
        <span className="co-cnt tabular-nums">{count} {count === 1 ? 'item' : 'items'}</span>
      </div>
      <div className="co-lines">
        {lines.map(({ product: p, qty }) => (
          <div className="co-line" key={p.id}>
            <div className="co-thumb"><Art p={p} /><i className="tabular-nums">{qty}</i></div>
            <div className="co-line-t">
              <span>{p.name}</span>
              <small className="tabular-nums">{money(p.price)} each</small>
            </div>
            <b className="tabular-nums">{money(p.price * qty)}</b>
          </div>
        ))}
      </div>

      <div className="co-disc">
        {showCode || applied ? (
          <form onSubmit={(e) => { e.preventDefault(); if (code.trim().toUpperCase() === 'CUTE10') setApplied(true) }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code (try CUTE10)" />
            <button type="submit" className="btn small">Apply</button>
          </form>
        ) : (
          <button type="button" className="adddisc" onClick={() => setShowCode(true)}>
            <span>🏷️</span> Have a discount code? Try <b>CUTE10</b>
          </button>
        )}
        {applied && <p className="ok">CUTE10 applied — you saved {money(disc)} 🎉</p>}
      </div>

      <div className="co-totals">
        <div className="co-row"><span>Subtotal</span><b className="tabular-nums">{money(subtotal)}</b></div>
        {applied && <div className="co-row disc"><span>Discount (10%)</span><b className="tabular-nums">−{money(disc)}</b></div>}
        <div className="co-row"><span>Shipping</span><b className="tabular-nums">{filled ? (ship ? money(ship) : 'Free ✨') : <small>Enter shipping address</small>}</b></div>
        <div className="co-row total"><span>Total</span><b className="tabular-nums"><em>INR</em> {money(total).replace('Rs. ', '₹')}</b></div>
      </div>
    </div>
  )

  return (
    <div className="co">
      <header className="co-top">
        <div className="co-top-in">
          <Link to="/cart" className="co-back">
            <Icon n="chevL" size={16} sw={2.2} /> <span>Back to Pouch</span>
          </Link>
          <Logo size="sm" />
          <span className="co-sec">🔒 Secure Checkout</span>
        </div>
      </header>

      <div className="co-mobbar container">
        <button type="button" className="co-toggle" onClick={() => setOpen(!open)}>
          <span>🛍️ {open ? 'Hide' : 'Show'} order summary <Icon n="chevD" size={16} style={{ transform: open ? 'rotate(180deg)' : 'none' }} /></span>
          <b className="tabular-nums">{money(total).replace('Rs. ', '₹')}</b>
        </button>
        {open && <div className="co-mobsum"><Summary /></div>}
      </div>

      <div className="co-grid">
        <form className="co-form" onSubmit={submit} onChange={form.onChange}>
          <section className="co-card">
            <div className="co-card-h"><span className="co-step">1</span><h2>Contact Information</h2></div>
            <Field><input name="email" type="email" required placeholder="Email address" defaultValue={user?.email || ''} /></Field>
            <label className="chk2"><input type="checkbox" defaultChecked /> Email me with cute drops &amp; order updates</label>
          </section>

          <section className="co-card">
            <div className="co-card-h"><span className="co-step">2</span><h2>Delivery Address</h2></div>
            <DropSelect
              variant="field"
              label="Country / Region"
              name="country"
              value={addr.country || 'India'}
              options={['India']}
              onChange={(v) => setAddr((a) => ({ ...a, country: v }))}
              className="co-dd"
            />
            <div className="cf-two">
              <Field><input name="first" required placeholder="First name" defaultValue={user?.name?.split(' ')[0] || ''} /></Field>
              <Field><input name="last" placeholder="Last name" /></Field>
            </div>
            <Field icon={<Icon n="search" size={17} />}><input name="address" required placeholder="House no., street address" /></Field>
            <Field><input name="apt" placeholder="Apartment, suite, landmark (optional)" /></Field>
            <div className="cf-two">
              <Field><input name="city" required placeholder="City" /></Field>
              <DropSelect
                variant="field"
                label="State"
                name="state"
                value={addr.state || 'Kerala'}
                options={STATES}
                searchable
                onChange={(v) => setAddr((a) => ({ ...a, state: v }))}
                className="co-dd"
              />
            </div>
            <div className="cf-two">
              <Field><input name="pin" required pattern="\d{6}" inputMode="numeric" placeholder="6-digit PIN code" /></Field>
              <Field><input name="phone" required inputMode="tel" placeholder="Phone number" /></Field>
            </div>
            <label className="chk2"><input type="checkbox" /> Save this information for next time</label>
          </section>

          <section className="co-card">
            <div className="co-card-h"><span className="co-step">3</span><h2>Shipping Method</h2></div>
            {filled ? (
              <div className="ship-ok">
                <span><input type="radio" checked readOnly /> Standard delivery (3–8 working days)</span>
                <b className="tabular-nums">{ship ? money(ship) : 'Free ✨'}</b>
              </div>
            ) : (
              <div className="ship-ph">Enter your city, PIN code, and street address above to calculate shipping.</div>
            )}
          </section>

          <section className="co-card">
            <div className="co-card-h"><span className="co-step">4</span><h2>Payment Method</h2></div>
            <p className="muted sm" style={{ marginTop: 0, marginBottom: 12 }}>All transactions are secure and encrypted.</p>
            <div className="paybox">
              <label className={`pb-h ${pay === 'online' ? 'on' : ''}`}>
                <input type="radio" checked={pay === 'online'} onChange={() => setPay('online')} />
                <span>Online Payment (UPI, Card, Netbanking)</span>
                <span className="chips"><i className="upi">UPI</i><i className="visa">VISA</i><i className="mc"><u /><u /></i><i className="more">+11</i></span>
              </label>
              {pay === 'online' && <div className="pb-b">Choose your preferred UPI app, card, or netbanking option on the next step.</div>}
              {settings.codEnabled && (
                <label className={`pb-h ${pay === 'cod' ? 'on' : ''}`}>
                  <input type="radio" checked={pay === 'cod'} onChange={() => setPay('cod')} />
                  <span>Cash on Delivery (COD)</span>
                </label>
              )}
            </div>

            <h3>Billing Address</h3>
            <div className="paybox" style={{ marginBottom: 0 }}>
              <label className={`pb-h ${billing === 'same' ? 'on' : ''}`}>
                <input type="radio" checked={billing === 'same'} onChange={() => setBilling('same')} />
                <b>Same as shipping address</b>
              </label>
              <label className={`pb-h ${billing === 'diff' ? 'on' : ''}`}>
                <input type="radio" checked={billing === 'diff'} onChange={() => setBilling('diff')} />
                <b>Use a different billing address</b>
              </label>
            </div>
            {billing === 'diff' && <div style={{ marginTop: 12 }}><Field><input placeholder="Billing address" required /></Field></div>}
          </section>

          <div className="co-mobtotal">
            <div className="co-thumb"><Art p={lines[0].product} /></div>
            <div><b>Total</b><small>{count} item{count > 1 ? 's' : ''}</small></div>
            <span><em>INR</em> <b className="tabular-nums">{money(total).replace('Rs. ', '₹')}</b></span>
          </div>

          {err && <p className="co-err" role="alert">{err}</p>}
          <button className="paynow" disabled={placing}>
            {placing && pay === 'cod'
              ? <><span className="btn-spin" aria-hidden="true" /> Placing order…</>
              : pay === 'cod' ? 'Place COD Order' : `Pay ${money(total).replace('Rs. ', '₹')}`}
          </button>
          <p className="co-links"><Link to="/policies/terms">Terms and policies</Link></p>
        </form>

        <aside className="co-side">
          <div className="co-sum-card">
            <Summary />
          </div>
        </aside>
      </div>

      {sheet && <PaySheet total={total} busy={placing} onClose={() => !placing && setSheet(false)} onPay={finish} />}
    </div>
  )
}
