import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'
// `auto` (ms): advances one card at a time on its own, loops back to the start, and pauses while the pointer is over it / a finger is on it
export default function Slider({ children, className = '', auto = 0, drag = false, drift = false }) {
  const r = useRef(null)
  const [hold, setHold] = useState(false)
  const pausedUntil = useRef(0)
  const pause = (ms = 1500) => { pausedUntil.current = Date.now() + ms }
  const go = (d) => { pause(2500); r.current.scrollBy({ left: d * r.current.clientWidth * 0.8, behavior: 'smooth' }) }
  useEffect(() => {
    const el = r.current
    if (!auto || hold || !el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      const card = el.firstElementChild
      if (!card || document.hidden) return
      const rc = el.getBoundingClientRect(); if (rc.bottom < 0 || rc.top > innerHeight) return // off screen: do not animate
      const step = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 16)
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: 'smooth' })
      else el.scrollBy({ left: step, behavior: 'smooth' })
    }, auto)
    return () => clearInterval(t)
  }, [auto, hold])
  // drift: slow endless auto-slide (children must be rendered twice so it loops seamlessly); the visitor can take over any time
  useEffect(() => {
    const el = r.current
    if (!drift || !el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0, pos = el.scrollLeft, lastSet = pos
    // do not write scrollLeft while the visitor scrolls (kills touch momentum = glitch); our own writes are told apart from theirs
    const onScroll = () => { if (Math.abs(el.scrollLeft - lastSet) > 2.5) { pos = el.scrollLeft; lastSet = pos; pause(700) } }
    el.addEventListener('scroll', onScroll, { passive: true })
    let half = el.scrollWidth / 2, visible = true
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { half = el.scrollWidth / 2 }) : null
    ro?.observe(el)
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting }) : null
    io?.observe(el)
    // time-based motion (same speed on 60 / 90 / 120 Hz screens) with an eased start and stop, so it glides instead of stepping or jerking
    const SPEED = 110 // px per second
    let last = 0, v = 0 // v: current speed factor 0..1
    const tick = (now) => {
      const dt = last ? Math.min(now - last, 50) : 16; last = now
      const go = Date.now() > pausedUntil.current && half > el.clientWidth && visible && !document.hidden
      v += ((go ? 1 : 0) - v) * Math.min(1, dt / 350)
      if (v > 0.01) {
        pos += SPEED * v * (dt / 1000); if (pos >= half) pos -= half
        el.scrollLeft = pos; lastSet = el.scrollLeft
      }
      raf = requestAnimationFrame(tick)
    }
    const hold = () => pause(1500), tStart = () => pause(60000), tEnd = () => pause(1800)
    el.addEventListener('pointerdown', hold); el.addEventListener('wheel', hold, { passive: true })
    el.addEventListener('touchstart', tStart, { passive: true }); el.addEventListener('touchend', tEnd, { passive: true }); el.addEventListener('touchcancel', tEnd, { passive: true })
    window.addEventListener('pointerup', hold)
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); el.removeEventListener('scroll', onScroll); el.removeEventListener('pointerdown', hold); el.removeEventListener('wheel', hold); el.removeEventListener('touchstart', tStart); el.removeEventListener('touchend', tEnd); el.removeEventListener('touchcancel', tEnd); window.removeEventListener('pointerup', hold) }
  }, [drift])
  // drag: mouse click-and-drag and the vertical wheel scroll the row sideways (touch already scrolls natively)
  useEffect(() => {
    const el = r.current
    if (!drag || !el) return
    let down = false, moved = false, x0 = 0, l0 = 0
    const dn = (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; l0 = el.scrollLeft }
    const mv = (e) => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) { moved = true; el.classList.add('is-drag') } if (moved) { el.scrollLeft = l0 - dx; pause(1500) } }
    const up = () => { if (!down) return; down = false; el.classList.remove('is-drag') }
    const noClick = (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }
    const noDrag = (e) => e.preventDefault()
    const wheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollLeft += e.deltaY } }
    el.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
    el.addEventListener('click', noClick, true); el.addEventListener('dragstart', noDrag); el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.removeEventListener('click', noClick, true); el.removeEventListener('dragstart', noDrag); el.removeEventListener('wheel', wheel) }
  }, [drag])
  return (
    <div className={`slider ${className}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHold(true) }} onPointerLeave={() => setHold(false)} onTouchStart={() => setHold(true)} onTouchEnd={() => setTimeout(() => setHold(false), 2500)}>
      <button className="sl-arrow l" onClick={() => go(-1)} aria-label="Previous"><Icon n="chevR" size={20} style={{ transform: 'scaleX(-1)' }} /></button>
      <div className="slider-track" ref={r}>{children}</div>
      <button className="sl-arrow r" onClick={() => go(1)} aria-label="Next"><Icon n="chevR" size={20} /></button>
    </div>
  )
}
