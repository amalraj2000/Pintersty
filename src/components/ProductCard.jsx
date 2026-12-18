import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { money } from '../data/products.js'
import { productImg } from '../data/images.js'
import { Icon } from './Icons.jsx'
import { Reveal } from './hooks.jsx'
<<<<<<< HEAD

export function Art({ p, big, variant = 0 }) {
  const bgs = [p.bg, '#fff3e0', '#e8f4ff', '#f3e8ff']
  const img = p.image || productImg(p)
  if (img) return <div className={`art art-photo ${big ? 'art-big' : ''}`}><img src={img} alt={p.name} loading="lazy" /></div>
  return (
    <div className={`art ${big ? 'art-big' : ''}`} style={{ background: `radial-gradient(circle at 28% 22%, #ffffffb0 0, transparent 55%), ${bgs[variant % 4]}` }}>
      <span className="art-emoji">{variant === 2 ? p.emoji + p.emoji : variant === 3 ? '🎁' : p.emoji}</span>
      {variant === 3 && <span className="art-sub">{p.emoji}</span>}
      <span className="art-alt" style={{ background: p.bg }}>{p.emoji}{p.emoji}{p.emoji}</span>
=======
import { LazyImage } from './Skeleton.jsx'

export function Art({ p, big, eager = false }) {
  const [imgErr, setImgErr] = useState(false)
  const fallback = productImg({ ...p, image: '' })
  const img = !imgErr && p.image ? p.image : productImg(p) || fallback
  return (
    <div className={`art art-photo ${big ? 'art-big' : ''}`}>
      <LazyImage src={img} alt={p.name} eager={eager} onError={() => setImgErr(true)} />
>>>>>>> development
    </div>
  )
}

const SW = ['#f8b4c8', '#ffe14d', '#e53935', '#7ad0ff', '#7ed957']

function QuickView({ p, onClose }) {
  const { addToCart } = useStore()
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Close"><Icon n="close" size={18} /></button>
        <Art p={p} />
        <div className="qv-info">
          <h3>{p.name}</h3>
          <div className="pprice"><b>{money(p.price)}</b> <s>{money(p.mrp)}</s></div>
          <p>{p.description}</p>
<<<<<<< HEAD
          <button className="btn block" disabled={p.soldOut} onClick={() => { addToCart(p.id); onClose() }}>{p.soldOut ? 'Sold out' : 'Add to cart'}</button>
=======
          <button className="btn block" disabled={p.soldOut} onClick={() => { addToCart(p.id); onClose() }}>{p.soldOut ? 'Sold out' : 'Add to Pouch'}</button>
>>>>>>> development
          <Link to={`/products/${p.handle}`} onClick={onClose} className="link">View full details</Link>
        </div>
      </div>
    </div>
  )
}

export default function ProductCard({ p, delay = 0 }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qv, setQv] = useState(false)
<<<<<<< HEAD
  const liked = wishlist.includes(p.id)
  const sw = p.id % 4 === 0 ? SW.slice(0, 3) : null
  const [a, b] = p.name.split(/ (.+)/)
=======
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const sw = p.id % 4 === 0 ? SW.slice(0, 3) : null
  const onAdd = () => {
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
>>>>>>> development
  return (
    <Reveal className="pcard" delay={delay}>
      <div className="pcard-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><Art p={p} /></Link>
<<<<<<< HEAD
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={20} fill={liked ? 'currentColor' : 'none'} /></button>
        <button className="pc-eye" onClick={() => setQv(true)} aria-label="Quick view"><Icon n="eye" size={19} /></button>
        {p.soldOut && <span className="soldout">Sold out</span>}
      </div>
      <div className="pc-info">
        <Link to={`/products/${p.handle}`} className="pc-name">{a}<br />{b}</Link>
        {sw && <span className="sw">{sw.map((c) => <i key={c} style={{ background: c }} />)}<small>+{p.id % 7 + 1}</small></span>}
      </div>
      <div className="pprice"><b>{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
      <button className="pc-add" disabled={p.soldOut} onClick={() => addToCart(p.id)}>{p.soldOut ? 'Sold out' : <>Add to Pouch <Icon n="bag" size={18} /></>}</button>
=======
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
>>>>>>> development
      {qv && <QuickView p={p} onClose={() => setQv(false)} />}
    </Reveal>
  )
}

export function FCard({ p, delay = 0 }) {
  const { addToCart, toggleWish, wishlist } = useStore()
<<<<<<< HEAD
  const liked = wishlist.includes(p.id)
  const rs = (n) => '₹' + n.toLocaleString('en-IN')
=======
  const [added, setAdded] = useState(false)
  const liked = wishlist.includes(p.id)
  const rs = (n) => '₹' + n.toLocaleString('en-IN')
  const onAdd = () => {
    addToCart(p.id)
    setAdded(true)
    setTimeout(() => setAdded(false), 1100)
  }
>>>>>>> development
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
<<<<<<< HEAD
          <span className="fc-meta">{p.popular && <em className="best">🔥 Best Seller</em>}<span className="fc-rate"><Icon n="star" size={13} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {p.rating} <small>({p.reviews})</small></span></span>
          <button className="fc-add" disabled={p.soldOut} onClick={() => addToCart(p.id)}>{p.soldOut ? 'Sold out' : <><Icon n="plus" size={15} sw={2.6} /> Add to Pouch</>}</button>
=======
          <span className="fc-meta">
            {p.popular && <em className="best">🔥 Best Seller</em>}
            <span className="fc-rate"><Icon n="star" size={13} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {p.rating} <small>({p.reviews})</small></span>
          </span>
          <button className={`fc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
            {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={15} sw={2.6} /> Added</> : <><Icon n="plus" size={15} sw={2.6} /> Add to Pouch</>}
          </button>
>>>>>>> development
        </div>
      </div>
    </Reveal>
  )
}
