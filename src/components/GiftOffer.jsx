import { Link } from 'react-router-dom'
import { FREE_GIFT_MIN, money } from '../data/products.js'
import { Icon } from './Icons.jsx'

// "Add ₹50 more to get a free gift!" progress note for the cart, the cart drawer and the checkout summary
export default function GiftOffer({ subtotal, className = '', onNavigate }) {
  if (!(subtotal > 0)) return null
  const left = Math.max(0, FREE_GIFT_MIN - subtotal)
  const done = left === 0
  const pct = Math.min(100, Math.round((subtotal / FREE_GIFT_MIN) * 100))
  // once unlocked the whole note is a link to the gift photos; before that it is just a progress message
  const Wrap = ({ className: c, children }) => done
    ? <Link to="/collections/gift-picks" className={`${c} go-link`} onClick={onNavigate}>{children}</Link>
    : <div className={c} role="status">{children}</div>
  return (
    <Wrap className={`gift-offer${done ? ' done' : ''} ${className}`}>
      <span className="go-ic" aria-hidden="true"><Icon n="gift" size={20} sw={1.9} /></span>
      <div className="go-txt">
        {done
          ? <b>🎉 You&apos;ve unlocked a free gift!</b>
          : <b>Add <span className="go-amt">{money(left)}</span> more to get a free gift!</b>}
        <small>{done ? 'Tap to see the gift photos and choose yours →' : `Free gift on orders of ${money(FREE_GIFT_MIN)} or more`}</small>
        <i className="go-bar" aria-hidden="true"><u style={{ width: pct + '%' }} /></i>
      </div>
    </Wrap>
  )
}
