import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Slider from './Slider.jsx'
import { allApproved } from '../data/reviews.js'
import { Art, FCard } from './ProductCard.jsx'
import { Reveal } from './hooks.jsx'
import { Icon, Quote } from './Icons.jsx'
import { LazyImage } from './Skeleton.jsx'
import { categoryImg } from '../data/images.js'
import { categories, products, priceBands, testimonials, FREE_SHIP, settings } from '../data/products.js'

export function SectionHead({ icon, title, to, center }) {
  return (
    <Reveal className={`sh ${center ? 'center' : ''}`}>
      <h2>{title}</h2>
      {to && <Link to={to} className="sh-all">View All <Icon n="arrow" size={16} sw={2.2} /></Link>}
    </Reveal>
  )
}

// round category buttons: the photo set in admin (Categories → Image), else our default photo
export function CatCircles() {
  const list = categories.filter((c) => !c.status || c.status === 'active')
  return (
    <section className="container hs-cats" aria-label="Shop by category">
      <div className="cc-row">
        <div className="cc-track">
          {list.map((c, i) => (
            <Reveal key={c.slug} dir="zoom" delay={Math.min(i, 8) * 70} className="cc-w"><Link to={`/collections/${c.slug}`} className="cc">
              <span className="cc-ic"><LazyImage src={c.image || categoryImg(c.slug)} alt="" eager={i < 8} /></span>
              <b>{c.name}</b>
            </Link></Reveal>
          ))}
          {/* second copy so the tablet / desktop marquee loops seamlessly */}
          {list.map((c) => (
            <div key={`d-${c.slug}`} className="cc-w cc-dup" aria-hidden="true"><Link to={`/collections/${c.slug}`} className="cc" tabIndex={-1}>
              <span className="cc-ic"><LazyImage src={c.image || categoryImg(c.slug)} alt="" /></span>
              <b>{c.name}</b>
            </Link></div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function ProductSection({ title, to, list, icon = 'star', count = 10, panel = false }) {
  const items = list.slice(0, count)
  if (!items.length) return null
  return (
    <section className={`container hs-prod ${panel ? 'is-panel' : ''}`}>
      <SectionHead icon={icon} title={title} to={to} />
      <div className="fgrid">{items.map((p, i) => <FCard key={p.id} p={p} delay={(i % 5) * 60} eager={i < 5} />)}</div>
    </section>
  )
}

export function TrustStrip() {
  const items = [['truck', 'Free Shipping', `Orders above ₹${FREE_SHIP}`], ['refresh', 'Easy Returns', '7-day hassle-free'], ['basket', settings.codEnabled ? 'Cash on Delivery' : 'Prepaid Checkout', 'Pay the way you like'], ['gift', 'Gift Ready', 'Cute packaging on request'], ['shield', 'Secure & Reliable', 'Safe checkout every time'], ['chat', 'Friendly Support', 'We reply fast on WhatsApp']]
  return (
    <section className="container hs-trust" aria-label="Why shop with us">
      {items.map(([icon, t, d], i) => <Reveal key={t} dir="zoom" delay={i * 80}><i><Icon n={icon} size={22} sw={1.7} /></i><span><b>{t}</b><small>{d}</small></span></Reveal>)}
    </section>
  )
}

export function Budget() {
  if (!products.length) return null
  const items = priceBands.map((n) => ({ n, p: [...products].filter((p) => p.price <= n).sort((a, b) => b.price - a.price)[0] || products[0] }))
  return (
    <section className="container hs-budget">
      <SectionHead icon="tag" title="Pick Your Budget" />
      <Slider>
        {items.map(({ n, p }) => (
          <Link key={n} to={`/collections/under-${n}`} className="bud">
            <span className="bud-img"><Art p={p} /></span>
            <b>Under ₹{n}</b>
          </Link>
        ))}
      </Slider>
    </section>
  )
}

export function Reviews() {
  const track = useRef(null)
  const [idx, setIdx] = useState(0)
  const [pv, setPv] = useState(3) // cards visible at once: 3 desktop, 2 tablet, 1 phone
  const hold = useRef(false)
  // every approved review from the admin (newest first, capped at 100 so the page stays light); the built-in quotes only show until the first review is approved
  const real = [...allApproved()].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 100)
  const list = real.length ? real.map((r) => [r.name || 'Customer', Math.min(5, Math.max(1, Number(r.rating) || 5)), r.text]) : testimonials.map(([nm, , t]) => [nm, 5, t])
  const n = list.length
  const stops = Math.max(1, n - pv + 1)
  const measure = () => {
    const t = track.current
    if (!t || !t.children[0]) return null
    const w = t.children[0].getBoundingClientRect().width
    const gap = parseFloat(getComputedStyle(t).columnGap) || 0
    return { step: w + gap, pv: Math.max(1, Math.round((t.clientWidth + gap) / (w + gap))) }
  }
  const go = (i) => {
    const m = measure(); if (!m) return
    const k = (i + stops) % stops
    track.current.scrollTo({ left: k * m.step, behavior: 'smooth' })
  }
  useEffect(() => {
    const t = track.current
    const onScroll = () => { const m = measure(); if (m) setIdx(Math.round(t.scrollLeft / m.step)) }
    const onSize = () => { const m = measure(); if (m) setPv(m.pv) }
    onSize()
    t.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onSize)
    return () => { t.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onSize) }
  }, [])
  useEffect(() => {
    if (stops < 2) return
    const id = setInterval(() => { if (!hold.current && !document.hidden) go(idx + 1) }, 5000)
    return () => clearInterval(id)
  }, [idx, stops])
  const cur = Math.min(idx, stops - 1)
  return (
    <section className="container hs-rev">
      <SectionHead icon="heart" title="Kind Words From Our Pouch Pals" center />
      <div className="rev-wrap" onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }} onTouchStart={() => { hold.current = true }} onTouchEnd={() => { setTimeout(() => { hold.current = false }, 4000) }}>
        {stops > 1 && <button type="button" className="rev-arrow l" onClick={() => go(cur - 1)} aria-label="Previous review"><Icon n="chevR" size={20} style={{ transform: 'scaleX(-1)' }} /></button>}
        <div className="rev-row" ref={track}>
          {list.map(([nm, k, t], i) => (
            <article key={i + nm + t} className="rv">
              <span className="rv-q"><Quote /></span>
              <p>{t}</p>
              <div className="rv-by"><span className="rv-av">{nm[0]}</span><div><b>{nm}</b><span className="rv-stars">{'★'.repeat(k)}{k < 5 && <i className="rv-off">{'★'.repeat(5 - k)}</i>}</span></div></div>
            </article>
          ))}
        </div>
        {stops > 1 && <button type="button" className="rev-arrow r" onClick={() => go(cur + 1)} aria-label="Next review"><Icon n="chevR" size={20} /></button>}
      </div>
      {stops > 8 && <div className="rev-count" aria-live="polite">{cur + 1} / {stops}</div>}
      {stops > 1 && stops <= 8 && (
        <div className="rev-dots" role="tablist" aria-label="Reviews">
          {Array.from({ length: stops }, (_, i) => <button key={i} type="button" role="tab" aria-selected={i === cur} aria-label={`Review ${i + 1}`} className={i === cur ? 'on' : ''} onClick={() => go(i)} />)}
        </div>
      )}
    </section>
  )
}
