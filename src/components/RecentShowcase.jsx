import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { products } from '../data/products.js'
import { BestSellerRibbon } from './ProductCard.jsx'

const photos = (q) => (q ? [...new Set([q.image, ...(Array.isArray(q.images) ? q.images : [])].filter(Boolean))].slice(0, 6) : [])

// Mobile only: one best seller at a time. Its photos auto-advance; after the last photo the next best seller follows.
// A slide only advances once the NEXT photo is really downloaded, so the card never shows an empty box (slow networks included).
export default function RecentShowcase() {
  const list = products.filter((p) => p.bestseller && !p.soldOut && photos(p).length).slice(0, 12)
  const n = list.length
  const [step, setStep] = useState({ pi: 0, si: 0 })
  const ready = useRef(new Set()) // photo urls that are fully loaded
  const [, bump] = useState(0)
  const prev = useRef(null) // the slide shown before this one: it stays fully visible underneath while the new one fades in (no see-through dip)
  const shown = useRef('0:0')
  const p = list[step.pi % Math.max(n, 1)]
  const imgs = photos(p)

  const load = (src) => {
    if (!src || ready.current.has(src)) return
    const im = new Image()
    im.decoding = 'async'
    const done = () => { ready.current.add(src); bump((x) => x + 1) } // a broken photo must not block the loop either
    im.onerror = done
    im.src = src
    if (im.decode) im.decode().then(done, done); else im.onload = done // decoded, not just downloaded, so it paints instantly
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
  const key = step.pi % n + ':' + si
  if (shown.current !== key) { prev.current = shown.current; shown.current = key }
  return (
    <section className="recent-show" aria-label="Best sellers">
      <Link to={`/products/${p.handle}`} className="rs-card">
        <div className="rs-img">
          {/* every best seller keeps its own stable layer: the first one stays mounted all the time and the next one is mounted a step early,
              so nothing is created (and nothing flashes blank) at the moment it becomes visible, including the wrap back to the first product */}
          {list.map((q, qi) => {
            const cur = step.pi % n
            const pv = Number(String(prev.current || '').split(':')[0])
            if (!(qi === 0 || qi === cur || qi === (cur + 1) % n || qi === pv)) return null // pv = the product shown just before: it stays under the incoming one
            return (
              <div key={q.id} className={`rs-prod${qi === cur ? ' on' : ''}`}>
                {photos(q).map((src, k) => (
                  <div key={src} className={`rs-slide${qi === cur && k === si ? ' on' : prev.current === qi + ':' + k ? ' prev' : ''}`}>
                    <img src={src} alt={qi === cur && k === si ? q.name : ''} decoding="async" loading="eager" referrerPolicy="no-referrer" />
                  </div>
                ))}
              </div>
            )
          })}
          <BestSellerRibbon />
          <span className="rs-dots">{imgs.map((_, k) => <i key={k} className={k === si ? 'on' : ''} />)}</span>
        </div>
      </Link>
    </section>
  )
}
