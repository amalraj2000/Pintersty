import { reviewStats } from '../data/reviews.js'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { money, colorNames, lowStock, restockText } from '../data/products.js'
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

// product-card image: with several photos it cross-fades through them on its own (staggered per product, paused on hover / reduced motion)
function SlideArt({ p, eager }) {
  const list = [...new Set([p?.image, ...(Array.isArray(p?.images) ? p.images : [])].filter(Boolean))].slice(0, 5)
  const [i, setI] = useState(0)
  const [seen, setSeen] = useState(1) // how many slides have been mounted so far: the rest are not downloaded until their turn comes
  const [hold, setHold] = useState(false)
  const [vis, setVis] = useState(false) // only animate cards that are actually on screen (keeps scrolling smooth with many cards)
  const box = useRef(null)
  const many = list.length > 1
  useEffect(() => {
    if (!many || !box.current || !('IntersectionObserver' in window)) { setVis(true); return }
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '80px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [many])
  useEffect(() => {
    if (!many || hold || !vis || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let t
    const tick = () => { if (!document.hidden) setI((n) => { const k = (n + 1) % list.length; setSeen((m) => Math.max(m, Math.min(list.length, k + 2))); return k }) }
    const start = setTimeout(() => { t = setInterval(tick, 1600) }, (p.id % 5) * 250)
    return () => { clearTimeout(start); clearInterval(t) }
  }, [many, hold, vis, list.length, p.id])
  if (!many) return <Art p={p} eager={eager} />
  return (
    <div ref={box} className="art art-photo art-slides">
      {list.map((src, n) => (n < Math.max(seen, 2) || n === i) && (
        <div key={src} className={`slide ${n === i ? 'on' : ''}`} aria-hidden={n !== i}>
          <LazyImage src={src} alt={n === i ? p.name : ''} eager={eager && n === 0} />
        </div>
      ))}
      <span className="slide-dots" aria-hidden="true">{list.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</span>
    </div>
  )
}

// pink folded "Best seller" ribbon (cards + product page)
export function BestSellerRibbon({ className = '' }) {
  return (
    <span className={`bs-sign ${className}`} role="img" aria-label="Best seller">
      <svg viewBox="0 0 172 124" aria-hidden="true"><defs><linearGradient id="bsg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f2559e" /><stop offset="1" stopColor="#c01a66" /></linearGradient></defs><g transform="rotate(-12 86 62)"><path d="M24 84 C8 86 4 104 18 110 C32 116 48 106 46 90 L46 84 Z" fill="#8c0f4c" /><path d="M24 84 L46 84 L46 94 C40 88 30 86 24 84 Z" fill="#5d0733" opacity=".55" /><path d="M24 22 H140 L162 52 L140 82 H24 Z" fill="url(#bsg)" /><path d="M24 22 H140 L149 35 H24 Z" fill="#fff" opacity=".2" /><path d="M140 22 L162 52 L140 82 L146 52 Z" fill="#000" opacity=".12" /><text x="34" y="52" fill="#fff" fontFamily="Fredoka, system-ui, sans-serif" fontWeight="700" fontSize="25" letterSpacing=".5">BEST</text><text x="98" y="42" fill="#ffe08a" fontFamily="system-ui, sans-serif" fontSize="14">★★★</text><text x="34" y="77" fill="#fff" fontFamily="Fredoka, system-ui, sans-serif" fontWeight="700" fontSize="25" letterSpacing=".5">SELLER</text></g></svg>
    </span>
  )
}

// product name on one line; when it is too long for the card it slides sideways (back and forth) so the whole name can be read
function NameLink({ to, className, name }) {
  const box = useRef(null)
  const txt = useRef(null)
  useEffect(() => {
    const b = box.current, t = txt.current
    if (!b || !t) return
    const measure = () => {
      const d = Math.ceil(t.scrollWidth - b.clientWidth)
      if (d > 2) { b.style.setProperty('--mq-d', `${d}px`); b.style.setProperty('--mq-t', `${Math.max(4, d / 28 + 3)}s`); b.classList.add('mq-on') }
      else b.classList.remove('mq-on')
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(b)
    return () => ro?.disconnect()
  }, [name])
  return <Link ref={box} to={to} className={className}><span ref={txt} className="mq">{name}</span></Link>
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
      {p.bestseller && !p.soldOut && <BestSellerRibbon />}
      <div className="pcard-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><SlideArt p={p} eager={eager} /></Link>
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={19} fill={liked ? 'currentColor' : 'none'} /></button>
        {p.soldOut ? <span className="soldout">Sold out</span> : p.mrp > p.price && <span className="sale-badge">Sale</span>}
        {lowStock(p) ? <span className="stock-hint low">Only {p.stock} left</span> : restockText(p) ? <span className="stock-hint back">Back {restockText(p)}</span> : null}
      </div>
      <div className="pc-info">
        <NameLink to={`/products/${p.handle}`} className="pc-name" name={p.name} />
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
      {p.bestseller && !p.soldOut && <BestSellerRibbon />}
      <div className="fc-img">
        <Link to={`/products/${p.handle}`} aria-label={p.name}><SlideArt p={p} eager={eager} /></Link>
        {p.soldOut ? <span className="soldout">Sold out</span> : p.mrp > p.price && <span className="sale-badge">Sale</span>}
        {lowStock(p) ? <span className="stock-hint low">Only {p.stock} left</span> : restockText(p) ? <span className="stock-hint back">Back {restockText(p)}</span> : null}
        <button className={`pc-heart ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={18} fill={liked ? 'currentColor' : 'none'} /></button>
      </div>
      <div className="fc-info">
        <NameLink to={`/products/${p.handle}`} className="fc-name" name={p.name} />
        {(() => { const rs2 = reviewStats(p.id); return rs2.n > 0 ? <span className="fc-rate"><Icon n="star" size={14} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {rs2.avg} <small>({rs2.n})</small></span> : <span className="fc-rate"><small>No reviews yet</small></span> })()}
        <div className="fc-price"><b className="pr">{rs(p.price)}</b>{p.mrp > p.price && <s>{rs(p.mrp)}</s>}</div>
        <button className={`fc-add ${added ? 'added' : ''}`} disabled={p.soldOut} onClick={onAdd}>
          {p.soldOut ? 'Sold out' : added ? <><Icon n="check" size={15} sw={2.6} /> Added</> : <><Icon n="bag" size={16} sw={2.2} /> Add to Cart</>}
        </button>
      </div>
    </Reveal>
  )
}
