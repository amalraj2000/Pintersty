import { reviewStats } from '../data/reviews.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { money, colorNames } from '../data/products.js'
import { productImg } from '../data/images.js'
import { Icon } from './Icons.jsx'
import { Reveal } from './hooks.jsx'
import { LazyImage } from './Skeleton.jsx'

export function Art({ p, big, eager = false }) {
  const [imgErr, setImgErr] = useState(false)
  const primary = p?.image || (Array.isArray(p?.images) && p.images[0]) || ''
  useEffect(() => {
    setImgErr(false)
  }, [primary, p?.id])
  const fallback = productImg({ ...p, image: '' })
  const img = !imgErr && primary ? primary : productImg(p) || fallback
  return (
    <div className={`art art-photo ${big ? 'art-big' : ''}`}>
      <LazyImage src={img} alt={p.name} eager={eager} onError={() => setImgErr(true)} />
    </div>
  )
}

const SW = ['#f8b4c8', '#ffe14d', '#e53935', '#7ad0ff', '#7ed957']

export default function ProductCard({ p, delay = 0, eager = false, instant = false }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const sw = Array.isArray(p.colors) && p.colors.length
    ? p.colors.slice(0, 4).map((c) => (typeof c === 'string' ? c : c.hex))
    : p.id % 4 === 0 ? SW.slice(0, 3) : null
  const Wrap = instant ? 'div' : Reveal // long lists skip the fade-in so fast scrolling never shows empty cards
  const nav = useNavigate()
  const needsColor = colorNames(p).length > 0
  const onAdd = () => {
    if (needsColor) { nav(`/products/${p.handle}`); return }
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
  return (
    <Wrap className="pcard" {...(instant ? {} : { delay })}>
      <div className="pcard-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><Art p={p} eager={eager} /></Link>
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={19} fill={liked ? 'currentColor' : 'none'} /></button>
        {p.soldOut ? <span className="soldout">Sold out</span> : p.mrp > p.price && <span className="sale-badge">Sale</span>}
      </div>
      <div className="pc-info">
        <Link to={`/products/${p.handle}`} className="pc-name">{p.name}</Link>
        {sw && <span className="sw">{sw.map((c) => <i key={c} style={{ background: c }} />)}<small>+{p.id % 7 + 1}</small></span>}
      </div>
      <div className="pc-foot">
        <div className="pprice"><b className="pr">{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
        <button className={`pc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
          {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={16} sw={2.6} /> Added</> : <><Icon n="bag" size={17} sw={2.2} /> Add to Cart</>}
        </button>
      </div>
    </Wrap>
  )
}

export function FCard({ p, delay = 0, eager = false }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const rs = (n) => '₹' + n.toLocaleString('en-IN')
  const nav = useNavigate()
  const needsColor = colorNames(p).length > 0
  const onAdd = () => {
    if (needsColor) { nav(`/products/${p.handle}`); return }
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
  return (
    <Reveal className="fcard" delay={delay}>
      <div className="fc-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><Art p={p} eager={eager} /></Link>
        {p.soldOut ? <span className="soldout">Sold out</span> : p.mrp > p.price && <span className="sale-badge">Sale</span>}
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={18} fill={liked ? 'currentColor' : 'none'} /></button>
      </div>
      <div className="fc-info">
        <Link to={`/products/${p.handle}`} className="fc-name">{p.name}</Link>
        {(() => { const rs2 = reviewStats(p.id); return rs2.n > 0 ? <span className="fc-rate"><Icon n="star" size={14} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {rs2.avg} <small>({rs2.n})</small></span> : <span className="fc-rate"><small>No reviews yet</small></span> })()}
        <div className="fc-price"><b className="pr">{rs(p.price)}</b>{p.mrp > p.price && <s>{rs(p.mrp)}</s>}</div>
        <button className={`fc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
          {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={15} sw={2.6} /> Added</> : <><Icon n="bag" size={16} sw={2.2} /> Add to Cart</>}
        </button>
      </div>
    </Reveal>
  )
}
