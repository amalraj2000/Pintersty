import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { money } from '../data/products.js'
import { shipping } from './Cart.jsx'

export default function Checkout() {
  const { lines, subtotal, user, placeOrder } = useStore()
  const [done, setDone] = useState(null)
  const [pay, setPay] = useState('cod')
  if (done) return <div className="container section center"><h1 className="page-h">Thank you! 🎉</h1><p>Your order <b>{done.id}</b> is confirmed. (Demo store – no payment was taken.)</p><Link to="/track-order" className="btn">Track order</Link></div>
  if (!lines.length) return <div className="container section center"><h1 className="page-h">Nothing to check out</h1><Link to="/collections/all" className="btn">Go shopping</Link></div>
  const ship = shipping(subtotal)
  const submit = (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    setDone(placeOrder({ customer: f, payment: pay, total: subtotal + ship }))
  }
  return (
    <form className="container section two" onSubmit={submit}>
      <div>
        <h1 className="page-h">Checkout</h1>
        <fieldset><legend>Contact</legend><input name="email" type="email" required placeholder="Email" defaultValue={user?.email || ''} /><input name="phone" required placeholder="Phone" /></fieldset>
        <fieldset><legend>Delivery</legend>
          <input name="name" required placeholder="Full name" defaultValue={user?.name || ''} /><input name="address" required placeholder="Address" />
          <div className="two-in"><input name="city" required placeholder="City" /><input name="pin" required pattern="\d{6}" placeholder="PIN code" /></div><input name="state" required placeholder="State" /></fieldset>
        <fieldset><legend>Payment</legend>
          {[['cod', 'Cash on delivery'], ['upi', 'UPI'], ['card', 'Credit / debit card']].map(([v, l]) => <label key={v} className="radio"><input type="radio" checked={pay === v} onChange={() => setPay(v)} /> {l}</label>)}
          <small className="muted">Demo only — no real payment is processed.</small></fieldset>
        <button className="btn">Place order · {money(subtotal + ship)}</button>
      </div>
      <aside className="summary">
        <h3>Your items</h3>
        {lines.map(({ product: p, qty }) => <div className="row" key={p.id}><span>{p.emoji} {p.name} × {qty}</span><b>{money(p.price * qty)}</b></div>)}
        <div className="row"><span>Shipping</span><b>{ship ? money(ship) : 'Free'}</b></div>
        <div className="row total"><span>Total</span><b>{money(subtotal + ship)}</b></div>
      </aside>
    </form>
  )
}
