import { Link } from 'react-router-dom'
import { GIFT_STEPS, giftCount, giftBase, FREE_SHIP, money } from '../data/products.js'
import { Icon } from './Icons.jsx'

// Cart / drawer / checkout note: ₹499 → 1 gift, ₹999 → 2, ₹1499 → 3, then free shipping at the store's free-shipping amount
export default function GiftOffer({ subtotal, className = '', onNavigate, inline = false }) {
  if (!(subtotal > 0)) return null
  const amount = giftBase(subtotal) // order value including the shipping charge
  const got = giftCount(amount)
  const next = GIFT_STEPS.find((n) => amount < n)
  const shipLeft = Math.max(0, FREE_SHIP - subtotal)
  const goal = next ?? (shipLeft > 0 ? FREE_SHIP : amount)
  const cur = next ? amount : subtotal
  const left = Math.max(0, goal - cur)
  const prev = (next ? GIFT_STEPS : [FREE_SHIP]).filter((n) => n <= cur).pop() || 0
  const pct = left === 0 ? 100 : Math.min(100, Math.max(4, Math.round(((cur - prev) / (goal - prev)) * 100)))
  const done = got > 0
  const gifts = (n) => `${n} free gift${n > 1 ? 's' : ''}`
  let title, sub
  if (next && got) {
    title = <>🎉 {gifts(got)} unlocked!</>
    sub = <>Add <b className="go-amt">{money(left)}</b> more to get {gifts(got + 1)} →</>
  } else if (next) {
    title = <>Add <span className="go-amt">{money(left)}</span> more to get 1 free gift!</>
    sub = 'Tap to see the gifts →'
  } else if (shipLeft > 0) {
    title = <>🎉 3 free gifts unlocked! Add <span className="go-amt">{money(shipLeft)}</span> more for free shipping</>
    sub = 'Tap to see the gifts →'
  } else {
    title = <>🎉 3 free gifts + free shipping unlocked!</>
    sub = 'Tap to see the gift photos and choose yours →'
  }
  if (inline) { // at checkout the gifts are chosen right below: no link away from the page
    // FREE GIFT OFF: if (got > 0) sub = 'Choose your free gift' + (got > 1 ? 's' : '') + ' below ↓'
    if (got > 0) sub = null
    return (
      <div className={`gift-offer go-link${done ? ' done' : ''} ${className}`}>
        <span className="go-ic" aria-hidden="true"><Icon n="gift" size={20} sw={1.9} /></span>
        <div className="go-txt">
          <b>{title}</b>
          <small>{sub}</small>
          <i className="go-bar" aria-hidden="true"><u style={{ width: pct + '%' }} /></i>
        </div>
      </div>
    )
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
