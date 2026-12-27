import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { deliveryDays, money, FREE_SHIP, SHIP_FEE, LOW_STOCK } from '../data/products.js'
import GiftOffer from '../components/GiftOffer.jsx'

export const shipping = (sub) => (sub === 0 || sub >= FREE_SHIP ? 0 : SHIP_FEE)

export default function Cart() {
  const { lines, subtotal, setQty, removeFromCart, goCheckout, room } = useStore()
  if (!lines.length) return <div className="container section center"><h1 className="page-h">Your cart is empty</h1><Link to="/collections/all" className="btn">Continue shopping</Link></div>
  return (
    <div className="container section">
      <h1 className="page-h">Your cart</h1>
      <div className="two">
        <div>
          {lines.map(({ product: p, qty, color }) => (
            <div className="line big" key={p.id + '|' + (color || '')}>
              <div className="line-art"><Art p={p} /></div>
              <div className="line-info"><Link to={`/products/${p.handle}`}>{p.name}</Link>{color && <span className="line-color">Colour: {color}</span>}<span className="muted">{money(p.price)}</span>{Number(p.stock) <= LOW_STOCK || room(p.id) <= 0 ? <small className="line-stock">{room(p.id) <= 0 ? `Max available (${Math.max(0, Math.floor(Number(p.stock)))})` : `Only ${p.stock} in stock · you can add ${room(p.id)} more`}</small> : null}
                <div className="qty"><div className="qpill"><button onClick={() => setQty(p.id, qty - 1, color || '')} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(p.id, qty + 1, color || '')} disabled={room(p.id) <= 0} aria-label="Increase quantity">+</button></div><button className="rm-ic" onClick={() => removeFromCart(p.id, color || '')} aria-label="Remove item" title="Remove"><Icon n="trash" size={19} /></button></div></div>
              <b className="pr">{money(p.price * qty)}</b>
            </div>
          ))}
        </div>
        <aside className="summary">
          <h3>Order summary</h3>
          <GiftOffer subtotal={subtotal} />
          <div className="row"><span>Subtotal</span><b className="pr">{money(subtotal)}</b></div>
          <div className="row"><span>Shipping</span><b className={`pr${shipping(subtotal) ? '' : ' free-ship'}`}>{shipping(subtotal) ? money(shipping(subtotal)) : 'Free'}</b></div>
          {deliveryDays() && <div className="row"><span>Delivery</span><b className="pr">{deliveryDays()}</b></div>}
          <div className="row total"><span>Total</span><b className="pr">{money(subtotal + shipping(subtotal))}</b></div>
          <button type="button" className="btn block" onClick={goCheckout}>Check out</button>
        </aside>
      </div>
    </div>
  )
}
