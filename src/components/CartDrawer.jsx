import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { Art } from './ProductCard.jsx'
import { money, FREE_SHIP, GIFT_TIERS } from '../data/products.js'

const CONF = ['🎉', '✨', '💗', '🎀', '⭐', '🎊']

export default function CartDrawer() {
  const { drawer, closeDrawer, lines, subtotal, setQty, removeFromCart } = useStore()
  const next = GIFT_TIERS.find((t) => subtotal < t)
  const max = GIFT_TIERS[GIFT_TIERS.length - 1]
  const pct = Math.min(100, (subtotal / max) * 100)
  const unlocked = GIFT_TIERS.filter((t) => subtotal >= t).length
  const prev = useRef(unlocked)
  const [burst, setBurst] = useState(0)
  useEffect(() => { if (unlocked > prev.current) { setBurst((b) => b + 1); setTimeout(() => setBurst(0), 1800) } prev.current = unlocked }, [unlocked])
  return (
    <>
      <div className={`overlay ${drawer ? 'show' : ''}`} onClick={closeDrawer} />
      <aside className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        <div className="drawer-h"><h3>Your cart</h3><button onClick={closeDrawer} aria-label="Close">✕</button></div>
        <div className="progress">
          <p>{next ? <>You're <b>{money(next - subtotal)}</b> away from a <b>Free Gift</b></> : <b>You unlocked every free gift! 🎉</b>}</p>
          <div className="track">
            <div className="bar"><span style={{ width: pct + '%' }} /></div>
            <span className="truck" style={{ left: `calc(${Math.min(pct, 96)}% - 12px)` }}>🚚</span>
            {GIFT_TIERS.map((t) => <span key={t} className={`gift ${subtotal >= t ? 'open' : ''}`} style={{ left: `${(t / max) * 100}%` }}>{subtotal >= t ? '🎉' : '🎁'}<small>{t}</small></span>)}
          </div>
          <small>{subtotal >= FREE_SHIP ? 'Free shipping unlocked!' : `Free Shipping on orders above ${money(FREE_SHIP).replace('.00', '')}`}</small>
          {burst > 0 && <div className="confetti">{Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--x': `${(i - 7) * 22}px`, '--d': `${i * 40}ms` }}>{CONF[i % CONF.length]}</span>)}</div>}
        </div>
        <div className="drawer-body">
          {lines.length === 0 && <p className="muted center empty">🛍️<br />Your cart is empty.<br /><Link to="/collections/all" onClick={closeDrawer} className="btn small" style={{ marginTop: 12 }}>Start shopping</Link></p>}
          {lines.map(({ product: p, qty }) => (
            <div className="line" key={p.id}>
              <div className="line-art"><Art p={p} /></div>
              <div className="line-info">
                <Link to={`/products/${p.handle}`} onClick={closeDrawer}>{p.name}</Link>
                <b>{money(p.price)}</b>
                <div className="qty"><div className="qpill"><button onClick={() => setQty(p.id, qty - 1)} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(p.id, qty + 1)} aria-label="Increase quantity">+</button></div>
                  <button className="link" onClick={() => removeFromCart(p.id)}>Remove</button></div>
              </div>
            </div>
          ))}
        </div>
        {lines.length > 0 && (
          <div className="drawer-f">
            <div className="row"><span>Total <small>(Taxes included)</small></span><b>{money(subtotal)}</b></div>
            <Link to="/cart" className="btn ghost block" onClick={closeDrawer}>View cart</Link>
            <Link to="/checkout" className="btn block" onClick={closeDrawer}>Check out</Link>
          </div>
        )}
      </aside>
    </>
  )
}
