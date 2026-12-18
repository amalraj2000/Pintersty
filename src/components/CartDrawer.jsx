import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { Art } from './ProductCard.jsx'
<<<<<<< HEAD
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
=======
import { Icon } from './Icons.jsx'
import { money, FREE_SHIP, SHIP_FEE } from '../data/products.js'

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
  const { drawer, closeDrawer, lines, subtotal, count, setQty, removeFromCart } = useStore()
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

>>>>>>> development
  return (
    <>
      <div className={`overlay ${drawer ? 'show' : ''}`} onClick={closeDrawer} />
      <aside className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
<<<<<<< HEAD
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
=======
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

        <div className={`progress2 ${unlocked ? 'is-unlocked' : ''} ${popped ? 'just-popped' : ''}`}>
          {unlocked && (
            <div className="fs-card-glitter" aria-hidden="true">
              {CARD_SPARKS.map((s) => (
                <span
                  key={s.id}
                  style={{
                    left: `${s.left}%`,
                    top: `${s.top}%`,
                    fontSize: `${s.size}px`,
                    color: s.color,
                    animationDelay: `${s.delay}ms`,
                  }}
                >
                  {s.shape}
                </span>
              ))}
            </div>
          )}

          {unlocked ? (
            <div className="fs-pop-inline">
              <div className="fs-pop-ico" aria-hidden="true">
                <Icon n="truck" size={20} sw={2.1} />
                <span className="fs-pop-sparkle">✨</span>
              </div>
              <div className="fs-pop-copy">
                <b>Woohoo! Free Shipping Unlocked! 🎉</b>
                <small>Delivery is on us — you saved ₹{shipFee}</small>
              </div>
              <span className="p2-pct done tabular-nums">100%</span>
            </div>
          ) : (
            <div className="p2-top">
              <p className="p2-msg">
                Add <b>{money(remaining)}</b> more for <b>Free Shipping</b> ✨
              </p>
              <span className="p2-pct tabular-nums">{pct}%</span>
            </div>
          )}

          <div
            className="pbar2"
            role="progressbar"
            aria-label="Free shipping progress"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="pbar2-fill" style={{ width: `${pct}%` }}>
              {pct > 4 && <span className="pbar2-knob" aria-hidden="true" />}
            </div>
          </div>

          <div className="fs-row2">
            <div className={`fs-badge ${unlocked ? 'done' : ''}`}>
              <span className="fs-badge-ic">
                {unlocked ? <Icon n="check" size={12} sw={2.8} /> : <Icon n="truck" size={13} sw={2} />}
              </span>
              <span>{unlocked ? 'Free Shipping Applied' : `Free Shipping at ₹${target.toLocaleString('en-IN')}`}</span>
            </div>
          </div>
        </div>

        <div className="drawer-body">
          {lines.length === 0 && (
            <p className="muted center empty">
              🛍️<br />Your pouch is empty.<br />
              <Link to="/collections/all" onClick={closeDrawer} className="btn small" style={{ marginTop: 12 }}>
                Start shopping
              </Link>
            </p>
          )}
>>>>>>> development
          {lines.map(({ product: p, qty }) => (
            <div className="line" key={p.id}>
              <div className="line-art"><Art p={p} /></div>
              <div className="line-info">
                <Link to={`/products/${p.handle}`} onClick={closeDrawer}>{p.name}</Link>
                <b>{money(p.price)}</b>
<<<<<<< HEAD
                <div className="qty"><div className="qpill"><button onClick={() => setQty(p.id, qty - 1)} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(p.id, qty + 1)} aria-label="Increase quantity">+</button></div>
                  <button className="link" onClick={() => removeFromCart(p.id)}>Remove</button></div>
=======
                <div className="qty">
                  <div className="qpill">
                    <button onClick={() => setQty(p.id, qty - 1)} aria-label="Decrease quantity">−</button>
                    <span>{qty}</span>
                    <button onClick={() => setQty(p.id, qty + 1)} aria-label="Increase quantity">+</button>
                  </div>
                  <button className="link" onClick={() => removeFromCart(p.id)}>Remove</button>
                </div>
>>>>>>> development
              </div>
            </div>
          ))}
        </div>
<<<<<<< HEAD
        {lines.length > 0 && (
          <div className="drawer-f">
            <div className="row"><span>Total <small>(Taxes included)</small></span><b>{money(subtotal)}</b></div>
            <Link to="/cart" className="btn ghost block" onClick={closeDrawer}>View cart</Link>
            <Link to="/checkout" className="btn block" onClick={closeDrawer}>Check out</Link>
=======

        {lines.length > 0 && (
          <div className="drawer-f">
            <div className="row"><span>Total <small>(Taxes included)</small></span><b className="tabular-nums">{money(subtotal)}</b></div>
            <Link to="/cart" className="btn ghost block" onClick={closeDrawer}>View full pouch</Link>
            <Link to="/checkout" className="btn block" onClick={closeDrawer}>Check out →</Link>
>>>>>>> development
          </div>
        )}
      </aside>
    </>
  )
}
