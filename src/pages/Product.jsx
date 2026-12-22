import { useEffect, useRef, useState } from 'react'
import Slider from '../components/Slider.jsx'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard, { BestSellerRibbon } from '../components/ProductCard.jsx'
import { Icon, Social } from '../components/Icons.jsx'
import { LazyImage } from '../components/Skeleton.jsx'
import { productImg } from '../data/images.js'
import { useStore } from '../context/Store.jsx'
import { approvedFor, reviewStats } from '../data/reviews.js'
import { byHandle, money, products, FREE_SHIP, catalogFresh, colorNames, optionGroups } from '../data/products.js'
import { NotFound } from './Static.jsx'
import { PageLoader } from '../components/Skeleton.jsx'

const WA = <svg viewBox="0 0 32 32" width="20" height="20" fill="currentColor"><path d="M16 3a13 13 0 0 0-11 19.8L3 29l6.4-2A13 13 0 1 0 16 3Zm0 23.6c-2 0-3.9-.6-5.5-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.3-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.2.2 2.2 3.4 5.4 4.7 2 .8 2.8.9 3.8.7.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z" /></svg>
const XI = <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /></svg>
const LinkI = <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>

function ShareMenu({ product, img }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const phone = window.matchMedia('(max-width:767px)').matches
    const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !phone && !ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', off); document.addEventListener('touchstart', off)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', off); document.removeEventListener('touchstart', off) }
  }, [open])
  const url = typeof window !== 'undefined' ? window.location.href : ''
  const text = `Check out ${product.name} at Pintersty`
  const u = encodeURIComponent(url), t = encodeURIComponent(text)
  const abs = img && /^https?:/.test(img) ? img : ''
  const links = [
    ['WhatsApp', WA, `https://wa.me/?text=${t}%20${u}`],
    ['Facebook', Social.Facebook, `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Pinterest', Social.Pinterest, `https://pinterest.com/pin/create/button/?url=${u}&description=${t}${abs ? `&media=${encodeURIComponent(abs)}` : ''}`],
    ['X', XI, `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ['Email', <Icon key="m" n="mail" size={19} />, `mailto:?subject=${t}&body=${u}`],
  ]
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { window.prompt('Copy this link', url) } }
  const more = async () => { try { await navigator.share({ title: product.name, url }) } catch { /* cancelled */ } setOpen(false) }
  return (
    <div className="shm" ref={ref}>
      <button type="button" className="pdp-ic" aria-haspopup="menu" aria-expanded={open} aria-label="Share" onClick={() => setOpen(!open)}><Icon n="share" size={20} /></button>
      {open && <PopWrap>
        <div className="shm-bg" onClick={() => setOpen(false)} />
        <div className="shm-pop" role="menu">
          <b>Share this product</b>
          <div className="shm-grid">
            {links.map(([n, ic, href]) => <a key={n} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span>{ic}</span>{n}</a>)}
            <button type="button" role="menuitem" onClick={copy}><span>{LinkI}</span>{copied ? 'Copied!' : 'Copy link'}</button>
          </div>
          {typeof navigator !== 'undefined' && navigator.share && <button type="button" className="shm-more" onClick={more}>More options…</button>}
        </div>
      </PopWrap>}
    </div>
  )
}

// phones: render the share sheet on <body> so it is pinned above the bottom bar (page transitions would otherwise trap position:fixed)
function PopWrap({ children }) {
  const phone = typeof window !== 'undefined' && window.matchMedia('(max-width:767px)').matches
  return phone ? createPortal(<div className="shm-sheet">{children}</div>, document.body) : <>{children}</>
}

export default function Product() {
  const { handle } = useParams()
  const product = byHandle(handle)
  const { addToCart, toggleWish, wishlist, goCheckout } = useStore()
  const [qty, setQty] = useState(1)
  const [activeImg, setActiveImg] = useState(0)
  const [galHold, setGalHold] = useState(false)
  const [activeColor, setActiveColor] = useState(-1)
  const [colorErr, setColorErr] = useState(false)
  const [picked, setPicked] = useState({})
  const [open, setOpen] = useState('ship')
  const nav = useNavigate()

  useEffect(() => {
    setActiveImg(0)
    setActiveColor(-1)
    setColorErr(false)
    setPicked({})
    setQty(1)
  }, [handle])

  if (!product) return catalogFresh ? <NotFound /> : <PageLoader />
  const colors = Array.isArray(product.colors) ? product.colors : []
  const selectedColor = colors[activeColor]
  const wished = wishlist.includes(product.id)
  const needColor = colors.length > 0
  const groups = optionGroups(product)
  const pickedColor = needColor && activeColor >= 0 ? colorNames(product)[activeColor] : ''
  const missing = (needColor && !pickedColor) || groups.some((o) => !picked[o.name])
  // one text carries every choice, e.g. "Blush Pink, Size: M"
  const variant = [pickedColor, ...groups.map((o) => (picked[o.name] ? `${o.name}: ${picked[o.name]}` : ''))].filter(Boolean).join(', ')
  // every colour / option must be chosen before the item can be added / bought
  const guard = () => {
    if (missing) {
      setColorErr(true)
      document.querySelector('.pdp-colors.err, .pdp-opt.err, .pdp-colors, .pdp-opt')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    return true
  }

  const gallery = (Array.isArray(product.images) && product.images.length
    ? product.images
    : product.image
      ? [product.image]
      : [productImg(product)]
  ).filter(Boolean)
  const currentSrc = gallery[activeImg] || productImg(product)
  // auto-advance through the photos (restarts after a manual pick, paused while hovered / touched or with reduced motion)
  const galLen = gallery.length
  useEffect(() => {
    if (galLen < 2 || galHold || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setActiveImg((i) => (i + 1) % galLen), 2500)
    return () => clearTimeout(t)
  }, [galLen, galHold, activeImg])

  const reviews = approvedFor(product.id)
  const stats = reviewStats(product.id)
  // every other product, same category first, shown in one sliding row
  const related = products.filter((p) => p.id !== product.id).sort((a, b) => (b.category === product.category) - (a.category === product.category))

  return (
    <>
      <section className="container pdp section">
        <div className="pdp-media pdp-gallery">
          {gallery.length > 1 && (
            <div className="pdp-thumbs" role="tablist" aria-label="Product photos">
              {gallery.map((src, i) => (
                <button
                  key={`${i}-${src.length}-${src.slice(-16)}`}
                  type="button"
                  role="tab"
                  aria-selected={i === activeImg}
                  className={`pdp-thumb${i === activeImg ? ' on' : ''}`}
                  onClick={() => setActiveImg(i)}
                >
                  <img loading={i === 0 ? "eager" : "lazy"} decoding="async" src={src} alt={`${product.name} view ${i + 1}`} referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
          {gallery.length > 1 ? (
            <div className={`art art-photo art-big art-slides${product.bestseller && !product.soldOut ? ' has-bs' : ''}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setGalHold(true) }} onPointerLeave={() => setGalHold(false)} onTouchStart={() => setGalHold(true)} onTouchEnd={() => setTimeout(() => setGalHold(false), 2500)}>
              {gallery.map((src, i) => (
                <div key={`${i}-${src.slice(-16)}`} className={`slide ${i === activeImg ? 'on' : ''}`} aria-hidden={i !== activeImg}>
                  <LazyImage src={src} alt={i === activeImg ? product.name : ''} eager={i === 0} />
                </div>
              ))}
              {product.bestseller && !product.soldOut && <BestSellerRibbon className="bs-sign-pdp" />}
            </div>
          ) : (
            <div className={`art art-photo art-big${product.bestseller && !product.soldOut ? ' has-bs' : ''}`}>
              <LazyImage src={currentSrc} alt={product.name} eager />
              {product.bestseller && !product.soldOut && <BestSellerRibbon className="bs-sign-pdp" />}
            </div>
          )}
        </div>
        <div className="pdp-info">
          <Link className="muted" to={`/collections/${product.category}`}>{product.category.replaceAll('-', ' ')}</Link>
          <div className="pdp-title">
            <h1>{product.name}</h1>
            <div className="pdp-tools">
              <button type="button" className={`pdp-ic ${wished ? 'on' : ''}`} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggleWish(product.id)}><Icon n="heart" size={20} fill={wished ? 'currentColor' : 'none'} /></button>
              <ShareMenu product={product} img={currentSrc} />
            </div>
          </div>
          {stats.n > 0 && <a href="#reviews" className="pdp-rate"><span className="stars">★</span> <b>{stats.avg}</b> <small>· {stats.n} review{stats.n === 1 ? '' : 's'}</small></a>}
          <div className="pprice"><b className="pr">{money(product.price)}</b>{product.mrp > product.price && <s>{money(product.mrp)}</s>}</div>
          <p className="muted pdp-tax">Inclusive of all taxes</p>

          {colors.length > 0 && (
            <div className={`pdp-colors${colorErr ? ' err' : ''}`}>
              <span className="pdp-colors-lbl">
                Colour: <b>{selectedColor ? (selectedColor.name || selectedColor.hex || selectedColor) : 'Select a colour'}</b>
              </span>
              <div className="pdp-swatch-row" role="radiogroup" aria-label="Select color">
                {colors.map((c, i) => {
                  const hex = typeof c === 'string' ? c : c.hex
                  const name = typeof c === 'string' ? c : (c.name || c.hex)
                  return (
                    <button
                      key={`${hex}-${i}`}
                      type="button"
                      role="radio"
                      aria-checked={i === activeColor}
                      aria-label={name}
                      title={name}
                      className={`pdp-swatch${i === activeColor ? ' on' : ''}`}
                      onClick={() => { setActiveColor(i); setColorErr(false) }}
                    >
                      <span style={{ background: hex }} />
                    </button>
                  )
                })}
              </div>
              {colorErr && <p className="fld-err" role="alert">Please select a colour to continue.</p>}
            </div>
          )}

          {groups.map((o) => (
            <div className={`pdp-opt${colorErr && !picked[o.name] ? ' err' : ''}`} key={o.name}>
              <span className="pdp-colors-lbl">{o.name}: <b>{picked[o.name] || `Select ${o.name.toLowerCase()}`}</b></span>
              <div className="pdp-opt-row" role="radiogroup" aria-label={`Select ${o.name}`}>
                {o.values.map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={picked[o.name] === v} className={`pdp-pill${picked[o.name] === v ? ' on' : ''}`} onClick={() => { setPicked((x) => ({ ...x, [o.name]: v })); setColorErr(false) }}>{v}</button>
                ))}
              </div>
              {colorErr && !picked[o.name] && <p className="fld-err" role="alert">Please select a {o.name.toLowerCase()} to continue.</p>}
            </div>
          ))}

          <>
              <p className={`pdp-stock ${product.soldOut ? 'out' : ''}`}><i />{product.soldOut ? 'Sold out' : 'In stock'}</p>
              {!product.soldOut && <div className="qpill"><button aria-label="Decrease quantity" onClick={() => setQty((n) => Math.max(1, n - 1))}>−</button><span>{qty}</span><button aria-label="Increase quantity" onClick={() => setQty((n) => Math.min(product.stock || 1, n + 1))}>+</button></div>}
              {!product.soldOut && <div className="pdp-buy">
                <button className="btn pdp-add" onClick={() => guard() && addToCart(product.id, qty, true, variant)}>Add to cart</button>
                <button className="btn ghost pdp-add" onClick={() => { if (guard() && addToCart(product.id, qty, false, variant)) goCheckout() }}>Buy it now</button>
              </div>}
          </>
          <p className="muted pdp-safe">Guaranteed safe checkout</p>
          <div className="pdp-acc">
            <section className={open === 'ship' ? 'on' : ''}>
              <button type="button" aria-expanded={open === 'ship'} onClick={() => setOpen(open === 'ship' ? '' : 'ship')}>Shipping &amp; delivery<Icon n="chevR" size={16} sw={2.2} /></button>
              {open === 'ship' && <div><p>Fast delivery in 3–8 working days across India.</p><p>Free shipping on orders above ₹{FREE_SHIP}.</p></div>}
            </section>
            <section className={open === 'det' ? 'on' : ''}>
              <button type="button" aria-expanded={open === 'det'} onClick={() => setOpen(open === 'det' ? '' : 'det')}>Product details<Icon n="chevR" size={16} sw={2.2} /></button>
              {open === 'det' && <div><p>{product.description || 'A lovely little find, picked to make your everyday a bit brighter.'}</p></div>}
            </section>
          </div>
        </div>
      </section>
      {reviews.length > 0 && <section className="container section" id="reviews">
        <h2 className="page-h">Reviews for {product.name}</h2>
        <div className="rvp-sum"><b>{stats.avg}</b><span><span className="stars">{'★'.repeat(Math.round(stats.avg))}{'☆'.repeat(5 - Math.round(stats.avg))}</span><small>Based on {stats.n} review{stats.n === 1 ? '' : 's'}</small></span></div>
        <Slider className="rvp-slider">
          {reviews.map((r) => {
            const k = Math.min(5, Math.max(1, Number(r.rating) || 5))
            return (
              <article className="rvp card" key={r.id}>
                <div className="rvp-top">
                  <span className="rv-av">{(r.name || '?')[0].toUpperCase()}</span>
                  <div><b>{r.name}</b>{r.date && <small>{new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>}</div>
                  <span className="stars">{'★'.repeat(k)}{'☆'.repeat(5 - k)}</span>
                </div>
                <p>{r.text}</p>
              </article>
            )
          })}
        </Slider>
      </section>}
      {related.length > 0 && <section className="container section"><h2 className="page-h">Featured Products</h2><Slider className="rel-slider" auto={2500}>{related.map((p) => <ProductCard key={p.id} p={p} instant />)}</Slider></section>}
    </>
  )
}
