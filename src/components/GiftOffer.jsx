import { Link } from 'react-router-dom'
import { GIFT_STEPS, giftCount, FREE_SHIP, money } from '../data/products.js'
import { Icon } from './Icons.jsx'

// Cart / drawer / checkout note: ₹499 → 1 gift, ₹999 → 2, ₹1499 → 3, then free shipping at the store's free-shipping amount
export default function GiftOffer({ subtotal, className = '', onNavigate }) {
  if (!(subtotal > 0)) return null
  const got = giftCount(subtotal)
  const next = GIFT_STEPS.find((n) => subtotal < n)
  const shipLeft = Math.max(0, FREE_SHIP - subtotal)
  const goal = next ?? (shipLeft > 0 ? FREE_SHIP : subtotal)
  const left = Math.max(0, goal - subtotal)
  const prev = [...GIFT_STEPS, FREE_SHIP].filter((n) => n <= subtotal).pop() || 0
  const pct = left === 0 ? 100 : Math.min(100, Math.max(4, Math.round(((subtotal - prev) / (goal - prev)) * 100)))
  const done = got > 0
  const gifts = (n) => `${n} free gift${n > 1 ? 's' : ''}`
  let title, sub
  if (next) {
    title = <>Add <span className="go-amt">{money(left)}</span> more to get {gifts(got + 1)}!</>
    sub = got ? `🎉 ${gifts(got)} unlocked · tap to see the gifts →` : `Shop ${money(GIFT_STEPS[0])}+ for 1 gift, ${money(GIFT_STEPS[1])}+ for 2, ${money(GIFT_STEPS[2])}+ for 3 →`
  } else if (shipLeft > 0) {
    title = <>🎉 3 free gifts unlocked! Add <span className="go-amt">{money(shipLeft)}</span> more for free shipping</>
    sub = 'Tap to see the gifts →'
  } else {
    title = <>🎉 3 free gifts + free shipping unlocked!</>
    sub = 'Tap to see the gift photos and choose yours →'
  }
  return (
    <Link to="/collections/gift-picks" className={`gift-offer go-link${done ? ' done' : ''} ${className}`} onClick={onNavigate}>
      <span className="go-ic" aria-hidden="true"><Icon n="gift" size={20} sw={1.9} /></span>
      <div className="go-txt">
        <b>{title}</b>
        <small>{sub}</small>
        <i className="go-bar" aria-hidden="true"><u style={{ width: pct + '%' }} /></i>
      </div>
    </Link>
  )
}
