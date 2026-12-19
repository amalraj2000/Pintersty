import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { FREE_SHIP, SHIP_FEE, money } from '../data/products.js'

export default function Checkout() {
  const { lines, subtotal, placeOrder, user } = useStore()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const discount = code.trim().toUpperCase() === 'CUTE10' ? Math.round(subtotal * 0.1) : 0 // same rule the server applies
  const shipping = subtotal === 0 || subtotal >= FREE_SHIP ? 0 : SHIP_FEE

  if (!lines.length) return <section className="container section center"><h1 className="page-h">Your cart is empty</h1><Link className="btn" to="/collections/all">Continue shopping</Link></section>

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const form = new FormData(e.currentTarget)
    const details = {
      customer: { name: form.get('name'), email: form.get('email'), phone: form.get('phone'), address: form.get('address'), city: form.get('city'), pincode: form.get('pincode') },
      payment: form.get('payment'),
      code: form.get('code'),
    }
    try {
      const order = await placeOrder(details)
      navigate('/account', { state: { orderId: order.id } })
    } catch (err) {
      setError(err.message || 'We couldn’t place your order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="container section">
      <h1 className="page-h">Checkout</h1>
      <form className="two" onSubmit={submit}>
        <div>
          <fieldset><legend>Contact and delivery</legend>
            <div className="stack">
              <label>Name<input name="name" required defaultValue={user?.name || ''} autoComplete="name" /></label>
              <label>Email<input name="email" type="email" required defaultValue={user?.email || ''} autoComplete="email" /></label>
              <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
              <label>Address<textarea name="address" required autoComplete="street-address" rows="3" /></label>
              <div className="two-in"><label>City<input name="city" required autoComplete="address-level2" /></label><label>PIN code<input name="pincode" inputMode="numeric" required autoComplete="postal-code" /></label></div>
            </div>
          </fieldset>
          <fieldset><legend>Payment</legend><label className="radio"><input type="radio" name="payment" value="cod" defaultChecked /> Cash on delivery</label><label className="radio"><input type="radio" name="payment" value="online" /> Pay online</label></fieldset>
        </div>
        <aside className="summary"><h2>Order summary</h2>{lines.map(({ product, qty }) => <div className="row" key={product.id}><span>{product.name} × {qty}</span><b>{money(product.price * qty)}</b></div>)}<div className="row"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="row"><span>Shipping</span><b>{shipping ? money(shipping) : 'Free'}</b></div>{discount > 0 && <div className="row"><span>Discount (CUTE10)</span><b>−{money(discount)}</b></div>}<div className="row total"><span>Total</span><b>{money(subtotal - discount + shipping)}</b></div><label>Discount code<input name="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Optional" /></label>{error && <p role="alert" className="error">{error}</p>}<div className="co-btns"><Link className="btn ghost" to="/cart">← Return to cart</Link><button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button></div></aside>
      </form>
    </section>
  )
}
