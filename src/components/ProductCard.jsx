import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { money } from '../data/products.js'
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

function QuickView({ p, onClose }) {
  const { addToCart } = useStore()
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return createPortal((
    <div className="modal qv-modal" onClick={onClose}>
      <div className="qv-box" role="dialog" aria-modal="true" aria-label={`Quick view: ${p.name}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="qv-close" onClick={onClose} aria-label="Close"><Icon n="close" size={18} /></button>
        <Art p={p} big eager />
        <div className="qv-info">
          <h3>{p.name}</h3>
          <div className="pprice"><b>{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
          <p>{p.description || 'A lovely little find, picked to make your everyday a bit brighter.'}</p>
          <button type="button" className="btn block" disabled={p.soldOut} onClick={() => { addToCart(p.id); onClose() }}>{p.soldOut ? 'Sold out' : 'Add to Pouch'}</button>
          <Link to={`/products/${p.handle}`} onClick={onClose} className="link">View full details</Link>
        </div>
      </div>
    </div>
  ), document.body)
}

export default function ProductCard({ p, delay = 0 }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qv, setQv] = useState(false)
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const sw = Array.isArray(p.colors) && p.colors.length
    ? p.colors.slice(0, 4).map((c) => (typeof c === 'string' ? c : c.hex))
    : p.id % 4 === 0 ? SW.slice(0, 3) : null
  const onAdd = () => {
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
  return (
    <Reveal className="pcard" delay={delay}>
      <div className="pcard-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><Art p={p} /></Link>
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={19} fill={liked ? 'currentColor' : 'none'} /></button>
        <button className="pc-eye" onClick={() => setQv(true)} aria-label="Quick view"><Icon n="eye" size={18} /></button>
        {p.soldOut && <span className="soldout">Sold out</span>}
      </div>
      <div className="pc-info">
        <Link to={`/products/${p.handle}`} className="pc-name">{p.name}</Link>
        {sw && <span className="sw">{sw.map((c) => <i key={c} style={{ background: c }} />)}<small>+{p.id % 7 + 1}</small></span>}
      </div>
      <div className="pc-foot">
        <div className="pprice"><b>{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
        <button className={`pc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
          {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={16} sw={2.6} /> Added</> : <>Add to Pouch <Icon n="bag" size={17} /></>}
        </button>
      </div>
      {qv && <QuickView p={p} onClose={() => setQv(false)} />}
    </Reveal>
  )
}

export function FCard({ p, delay = 0 }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const rs = (n) => '₹' + n.toLocaleString('en-IN')
  const onAdd = () => {
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
  return (
    <Reveal className="fcard" delay={delay}>
      <div className="fc-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><Art p={p} /></Link>
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={18} fill={liked ? 'currentColor' : 'none'} /></button>
      </div>
      <div className="fc-info">
        <Link to={`/products/${p.handle}`} className="fc-name">{p.name}</Link>
        <div className="fc-price"><b>{rs(p.price)}</b>{p.mrp > p.price && <small>MRP <s>{rs(p.mrp)}</s></small>}</div>
        <div className="fc-foot">
          <span className="fc-meta">
            {p.popular && <em className="best"><Icon n="flame" size={13} /> Best Seller</em>}
            <span className="fc-rate"><Icon n="star" size={13} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {p.rating} <small>({p.reviews})</small></span>
          </span>
          <button className={`fc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
            {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={15} sw={2.6} /> Added</> : <><Icon n="plus" size={15} sw={2.6} /> Add to Pouch</>}
          </button>
        </div>
      </div>
    </Reveal>
  )
}
