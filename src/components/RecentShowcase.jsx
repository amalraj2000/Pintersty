import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { products } from '../data/products.js'
import { BestSellerRibbon } from './ProductCard.jsx'

const photos = (q) => (q ? [...new Set([q.image, ...(Array.isArray(q.images) ? q.images : [])].filter(Boolean))].slice(0, 6) : [])

// Mobile only: one best seller at a time. Its photos auto-advance; after the last photo the next best seller follows.
// A slide only advances once the NEXT photo is really downloaded, so the card never shows an empty box (slow networks included).
export default function RecentShowcase() {
  const list = products.filter((p) => p.bestseller && !p.soldOut).slice(0, 12)
  const n = list.length
  const [step, setStep] = useState({ pi: 0, si: 0 })
  const ready = useRef(new Set()) // photo urls that are fully loaded
  const [, bump] = useState(0)
  const p = list[step.pi % Math.max(n, 1)]
  const imgs = photos(p)

  const load = (src) => {
    if (!src || ready.current.has(src)) return
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => { ready.current.add(src); bump((x) => x + 1) }
    im.onerror = () => { ready.current.add(src); bump((x) => x + 1) } // a broken photo must not block the loop
    im.src = src
  }
  // start downloading this product's photos, the next product's, and the first product's (for the wrap-around)
  useEffect(() => {
    if (!n) return
    photos(list[step.pi % n]).forEach(load)
    photos(list[(step.pi + 1) % n]).forEach(load)
    photos(list[0]).forEach(load)
  }, [n, step.pi]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!n) return
    const t = setInterval(() => {
      if (document.hidden) return
      setStep((s) => {
        const cur = photos(list[s.pi % n])
        const next = s.si + 1 < cur.length ? { pi: s.pi, si: s.si + 1 } : { pi: (s.pi + 1) % n, si: 0 }
        const src = photos(list[next.pi % n])[next.si]
        if (src && !ready.current.has(src)) { load(src); return s } // next photo not here yet: wait, keep showing the current one
        return next
      })
    }, 1600)
    return () => clearInterval(t)
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!n || !p) return null
  const si = Math.min(step.si, imgs.length - 1)
  return (
    <section className="recent-show" aria-label="Best sellers">
      <Link to={`/products/${p.handle}`} className="rs-card">
        <div className="rs-img">
          {imgs.map((src, k) => (
            <div key={p.id + src} className={`rs-slide${k === si ? ' on' : ''}`}>
              <img src={src} alt={k === si ? p.name : ''} decoding="async" loading="eager" referrerPolicy="no-referrer" />
            </div>
          ))}
          <BestSellerRibbon />
          <span className="rs-dots">{imgs.map((_, k) => <i key={k} className={k === si ? 'on' : ''} />)}</span>
        </div>
      </Link>
    </section>
  )
}
