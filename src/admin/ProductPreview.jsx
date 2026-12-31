import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BestSellerRibbon } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { money, lowStock, restockText } from '../data/products.js'
import { productImg } from '../data/images.js'
import { Svg } from './ui.jsx'

// Popup that shows a product the way its storefront card looks. Heart and "Add to Cart" are for looks only.
export default function ProductPreview({ product: p, reviews = [], onClose }) {
  const own = [...new Set([p.image, ...(Array.isArray(p.images) ? p.images : [])].filter(Boolean))]
  const photos = own.length ? own : [productImg(p)].filter(Boolean)
  const [i, setI] = useState(0)

  // same auto-slide as the storefront card; choosing a photo restarts the wait
  useEffect(() => {
    if (photos.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI((n) => (n + 1) % photos.length), 1600)
    return () => clearTimeout(t)
  }, [i, photos.length])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((n) => (n + 1) % photos.length)
      if (e.key === 'ArrowLeft') setI((n) => (n - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose, photos.length])

  const approved = reviews.filter((r) => r.productId === p.id && r.status === 'approved')
  const avg = approved.length ? (approved.reduce((t, r) => t + (Number(r.rating) || 5), 0) / approved.length).toFixed(1) : ''
  const soldOut = p.soldOut || Number(p.stock) <= 0
  const shown = Math.min(i, photos.length - 1)

  return createPortal(
    <div className="pv-overlay" role="presentation" onClick={onClose}>
      <div className="pv-box" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="pv-close" onClick={onClose} aria-label="Close preview" autoFocus><Svg n="close" size={16} /></button>
        <div className="fcard pv-card">
          {p.bestseller && !soldOut && <BestSellerRibbon />}
          <div className="fc-img">
            <div className="art art-photo art-slides">
              {photos.map((src, n) => (
                <div key={n} className={`slide ${n === shown ? 'on' : ''}`} aria-hidden={n !== shown}>
                  <img src={src} alt={n === shown ? p.name : ''} referrerPolicy="no-referrer" />
                </div>
              ))}
            </div>
            {photos.length > 1 && (
              <div className="pv-dots">
                {photos.map((_, n) => <button type="button" key={n} className={n === shown ? 'on' : ''} onClick={() => setI(n)} aria-label={`View photo ${n + 1}`} />)}
              </div>
            )}
            {soldOut ? <span className="soldout">Sold out</span> : p.mrp > p.price && <span className="sale-badge">Sale</span>}
            {!soldOut && (lowStock(p) ? <span className="stock-hint low">Only {p.stock} left</span> : restockText(p) ? <span className="stock-hint back">Back {restockText(p)}</span> : null)}
            <span className="pc-heart" aria-hidden="true"><Icon n="heart" size={18} /></span>
          </div>
          <div className="fc-info">
            <span className="fc-name">{p.name}</span>
            <span className="fc-rate">{approved.length ? <><Icon n="star" size={14} sw={1.6} style={{ fill: '#ffb400', stroke: '#ffb400' }} /> {avg} <small>({approved.length})</small></> : <small>No reviews yet</small>}</span>
            <div className="fc-price"><b className="pr">{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
            <span className="fc-add" aria-hidden="true">{soldOut ? 'Sold out' : <><Icon n="bag" size={16} sw={2.2} /> Add to Cart</>}</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
