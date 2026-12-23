import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { products } from '../data/products.js'
import { BestSellerRibbon } from './ProductCard.jsx'
import { LazyImage } from './Skeleton.jsx'

// Mobile only: one product at a time from the best sellers. Its photos auto-advance; after the last photo the next recent product follows.
export default function RecentShowcase() {
  const list = products.filter((p) => p.bestseller && !p.soldOut).slice(0, 12)
  const [pi, setPi] = useState(0)
  const [si, setSi] = useState(0)
  const n = list.length
  const p = list[pi % Math.max(n, 1)]
  const imgs = p ? [...new Set([p.image, ...(Array.isArray(p.images) ? p.images : [])].filter(Boolean))].slice(0, 6) : []
  // warm the browser cache with the NEXT product's photos (and the first product's, for when the loop wraps) so the switch never waits on the network
  useEffect(() => {
    if (!n) return
    const warm = (q) => { const imgs = q ? [...new Set([q.image, ...(Array.isArray(q.images) ? q.images : [])].filter(Boolean))].slice(0, 6) : []; imgs.forEach((src) => { const im = new Image(); im.decoding = 'async'; im.src = src; im.decode?.().catch(() => {}) }) }
    warm(list[(pi + 1) % n]); warm(list[0])
  }, [n, pi]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!n) return
    const t = setTimeout(() => {
      if (document.hidden) return setSi((s) => s) // stay put in a background tab
      if (si + 1 < imgs.length) setSi(si + 1)
      else { setSi(0); setPi((x) => (x + 1) % n) }
    }, 1600)
    return () => clearTimeout(t)
  }, [n, pi, si, imgs.length])
  if (!n || !p) return null
  return (
    <section className="recent-show" aria-label="Best sellers">
      <Link to={`/products/${p.handle}`} className="rs-card">
        <div className="rs-img">
          {imgs.map((src, k) => (
            <div key={p.id + src} className={`rs-slide${k === si ? ' on' : ''}`}><LazyImage src={src} alt={k === si ? p.name : ''} eager /></div>
          ))}
          <BestSellerRibbon />
          <span className="rs-dots">{imgs.map((_, k) => <i key={k} className={k === si ? 'on' : ''} />)}</span>
        </div>
      </Link>
    </section>
  )
}
