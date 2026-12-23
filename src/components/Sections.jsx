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
  const rowRef = useRef(null)
  // slow auto-slide that the visitor can take over: swipe / drag / trackpad / wheel scroll the row,
  // auto-slide pauses while they interact and resumes shortly after; the copy keeps the loop seamless
  useEffect(() => {
    const row = rowRef.current
    if (!row || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0, pausedUntil = 0, pos = row.scrollLeft, lastSet = pos
    const pause = (ms = 2500) => { pausedUntil = Date.now() + ms }
    // never write scrollLeft while the visitor is scrolling (that kills touch momentum and makes it glitch):
    // any scroll we did not cause keeps the auto-slide paused until ~0.7s after it stops
    const onScroll = () => { if (Math.abs(row.scrollLeft - lastSet) > 2.5) { pos = row.scrollLeft; lastSet = pos; pause(700) } }
    row.addEventListener('scroll', onScroll, { passive: true })
    // measure once (and on resize) instead of reading layout every frame; idle frames do no work at all
    let half = row.scrollWidth / 2
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { half = row.scrollWidth / 2 }) : null
    ro?.observe(row)
    const tick = () => {
      if (Date.now() > pausedUntil && half > row.clientWidth) {
        pos += 1.6
        if (pos >= half) pos -= half
        row.scrollLeft = pos
        lastSet = pos
      }
      raf = requestAnimationFrame(tick)
    }
    const hold = () => pause(1500) // resumes 1.5s after the last manual scroll
    const tStart = () => pause(60000), tEnd = () => pause(1800)
    row.addEventListener('pointerdown', hold); row.addEventListener('touchstart', tStart, { passive: true }); row.addEventListener('touchend', tEnd, { passive: true }); row.addEventListener('touchcancel', tEnd, { passive: true })
    const wheel = (e) => {
      // a normal mouse wheel (vertical) scrolls the category row sideways
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); row.scrollLeft += e.deltaY; pos = row.scrollLeft }
      hold()
    }
    // click-and-drag with the mouse scrolls the row (touch already scrolls natively)
    let down = false, moved = false, startX = 0, startLeft = 0
    const dn = (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft; row.classList.add('is-drag') }
    const mv = (e) => { if (!down) return; const dx = e.clientX - startX; if (Math.abs(dx) > 4) moved = true; if (moved) { row.scrollLeft = startLeft - dx; pos = row.scrollLeft; hold() } }
    const up = () => { if (!down) return; down = false; row.classList.remove('is-drag'); hold() }
    const noClick = (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }
    const noDrag = (e) => e.preventDefault()
    row.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
    row.addEventListener('click', noClick, true); row.addEventListener('dragstart', noDrag)
    row.addEventListener('wheel', wheel, { passive: false });
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); row.removeEventListener('scroll', onScroll); row.removeEventListener('wheel', wheel); row.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); row.removeEventListener('click', noClick, true); row.removeEventListener('dragstart', noDrag); row.removeEventListener('pointerdown', hold); row.removeEventListener('touchstart', tStart); row.removeEventListener('touchend', tEnd); row.removeEventListener('touchcancel', tEnd) }
  }, [list.length])
  return (
    <section className="hs-cats-band" aria-label="Shop by category">
     <div className="container hs-cats">
      <h2 className="cc-title">Our Collections</h2>
      <div className="cc-row" ref={rowRef}>
        <div className="cc-track">
          {list.map((c, i) => (
            <Reveal key={c.slug} dir="zoom" delay={Math.min(i, 8) * 70} className="cc-w"><Link to={`/collections/${c.slug}`} className="cc">
              <span className="cc-ic"><LazyImage src={c.image || categoryImg(c.slug)} alt="" eager={i < 8} /></span>
              <i className="cc-go" aria-hidden="true"><Icon n="arrow" size={15} sw={2.4} /></i>
              <b>{c.name}</b>
            </Link></Reveal>
          ))}
          {/* second copy so the tablet / desktop marquee loops seamlessly */}
          {list.map((c) => (
            <div key={`d-${c.slug}`} className="cc-w cc-dup" aria-hidden="true"><Link to={`/collections/${c.slug}`} className="cc" tabIndex={-1}>
              <span className="cc-ic"><LazyImage src={c.image || categoryImg(c.slug)} alt="" /></span>
              <i className="cc-go" aria-hidden="true"><Icon n="arrow" size={15} sw={2.4} /></i>
              <b>{c.name}</b>
            </Link></div>
          ))}
        </div>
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
    <section className="hs-budget-band">
     <div className="container hs-budget">
      <SectionHead icon="tag" title="Pick Your Budget" />
      <Slider drag drift>
        {[...items, ...items].map(({ n, p }, i) => (
          <Link key={`${n}-${i}`} to={`/collections/under-${n}`} className="bud" {...(i >= items.length ? { 'aria-hidden': true, tabIndex: -1 } : {})}>
            <span className="bud-img">
              <Art p={p} />
              <span className="bud-shade" aria-hidden="true" />
              <span className="bud-name">{p.name}</span>
              <i className="bud-go" aria-hidden="true"><Icon n="arrow" size={18} sw={2} /></i>
            </span>
            <b>Under ₹{n}</b>
          </Link>
        ))}
      </Slider>
     </div>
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
