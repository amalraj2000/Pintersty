import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { Art } from './ProductCard.jsx'
import { Icon } from './Icons.jsx'
import { money, FREE_SHIP, SHIP_FEE, LOW_STOCK } from '../data/products.js'
import GiftOffer from './GiftOffer.jsx'

const GLITTER_COLORS = ['#FF1A75', '#FF66A3', '#FFD166', '#FFE58F', '#FFB3D9', '#FFFFFF']
const GLITTER_SHAPES = ['✦', '✧', '✨', '•', '◆', '⋆']

const SHOWER = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  left: ((i * 23 + (i % 5) * 9) % 94) + 3,
  drift: ((i % 7) - 3) * 18,
  delay: (i % 10) * 90,
  dur: 1700 + (i % 5) * 260,
  size: 9 + (i % 4) * 3,
  color: GLITTER_COLORS[i % GLITTER_COLORS.length],
  shape: GLITTER_SHAPES[i % GLITTER_SHAPES.length],
  rot: (i * 67) % 360,
}))

const CARD_SPARKS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: 6 + ((i * 19 + (i % 3) * 7) % 88),
  top: 10 + ((i * 29 + (i % 4) * 11) % 78),
  delay: (i % 6) * 240,
  size: 9 + (i % 3) * 3,
  color: GLITTER_COLORS[i % GLITTER_COLORS.length],
  shape: i % 3 === 0 ? '✦' : i % 3 === 1 ? '✧' : '•',
}))

export default function CartDrawer() {
  const { drawer, closeDrawer, lines, subtotal, count, setQty, removeFromCart, goCheckout, room } = useStore()
  const target = FREE_SHIP || 1000
  const shipFee = SHIP_FEE || 60
  const remaining = Math.max(0, target - subtotal)
  const pct = Math.min(100, Math.round((subtotal / target) * 100))
  const unlocked = subtotal >= target

  const wasUnlocked = useRef(unlocked)
  const wasOpen = useRef(drawer)
  const [burstKey, setBurstKey] = useState(0)
  const [popped, setPopped] = useState(false)

  useEffect(() => {
    const justUnlocked = unlocked && !wasUnlocked.current
    const justOpenedUnlocked = unlocked && drawer && !wasOpen.current

    wasUnlocked.current = unlocked
    wasOpen.current = drawer

    if (justUnlocked || justOpenedUnlocked) {
      setPopped(true)
      setBurstKey((k) => k + 1)
      const timer = setTimeout(() => setPopped(false), 2600)
      return () => clearTimeout(timer)
    }
  }, [unlocked, drawer])

  return (
    <>
      <div className={`overlay ${drawer ? 'show' : ''}`} onClick={closeDrawer} />
      <aside className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        {popped && drawer && (
          <div className="drawer-glitter" key={burstKey} aria-hidden="true">
            {SHOWER.map((g) => (
              <span
                key={g.id}
                className="g-piece"
                style={{
                  left: `${g.left}%`,
                  '--dx': `${g.drift}px`,
                  '--d': `${g.delay}ms`,
                  '--dur': `${g.dur}ms`,
                  '--rot': `${g.rot}deg`,
                  fontSize: `${g.size}px`,
                  color: g.color,
                }}
              >
                {g.shape}
              </span>
            ))}
          </div>
        )}

        <div className="drawer-h">
          <div className="drawer-ht">
            <h3>Your Pouch</h3>
            {count > 0 && <span className="pouch-cnt tabular-nums">{count} {count === 1 ? 'item' : 'items'}</span>}
          </div>
          <button onClick={closeDrawer} aria-label="Close"><Icon n="close" size={18} sw={2.2} /></button>
        </div>

        <GiftOffer subtotal={subtotal} className="in-drawer" onNavigate={closeDrawer} />

        <div className="drawer-body">
          {lines.length === 0 && (
            <p className="muted center empty">
              <Icon n="bag" size={38} /><br />Your pouch is empty.<br />
              <Link to="/collections/all" onClick={closeDrawer} className="btn small" style={{ marginTop: 12 }}>
                Start shopping
              </Link>
            </p>
          )}
          {lines.map(({ product: p, qty, color }) => (
            <div className="line" key={p.id + '|' + (color || '')}>
              <div className="line-art"><Art p={p} /></div>
              <div className="line-info">
                <Link to={`/products/${p.handle}`} onClick={closeDrawer}>{p.name}</Link>
                {color && <span className="line-color">Colour: {color}</span>}
                <b className="pr">{money(p.price)}</b>
                {Number(p.stock) <= LOW_STOCK || room(p.id) <= 0 ? <small className="line-stock">{room(p.id) <= 0 ? `Max available (${Math.max(0, Math.floor(Number(p.stock)))})` : `Only ${p.stock} in stock · you can add ${room(p.id)} more`}</small> : null}
                <div className="qty">
                  <div className="qpill">
                    <button onClick={() => setQty(p.id, qty - 1, color || '')} aria-label="Decrease quantity">−</button>
                    <span>{qty}</span>
                    <button onClick={() => setQty(p.id, qty + 1, color || '')} disabled={room(p.id) <= 0} aria-label="Increase quantity">+</button>
                  </div>
                  <button className="rm-ic" onClick={() => removeFromCart(p.id, color || '')} aria-label="Remove item" title="Remove"><Icon n="trash" size={19} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {lines.length > 0 && (
          <div className="drawer-f">
            <div className="row"><span>Total <small>(Taxes included)</small></span><b className="tabular-nums pr">{money(subtotal)}</b></div>
            <div className="drawer-btns">
              <Link to="/cart" className="dbtn dbtn-soft" onClick={closeDrawer} aria-label="View full pouch"><Icon n="bag" size={18} /> View pouch</Link>
              <button type="button" className="dbtn dbtn-main" onClick={() => { closeDrawer(); goCheckout() }}>Check out <Icon n="chevR" size={18} sw={2.6} /></button>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
