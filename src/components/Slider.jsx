import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'
// `auto` (ms): advances one card at a time on its own, loops back to the start, and pauses while the pointer is over it / a finger is on it
export default function Slider({ children, className = '', auto = 0 }) {
  const r = useRef(null)
  const [hold, setHold] = useState(false)
  const go = (d) => r.current.scrollBy({ left: d * r.current.clientWidth * 0.8, behavior: 'smooth' })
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
  return (
    <div className={`slider ${className}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHold(true) }} onPointerLeave={() => setHold(false)} onTouchStart={() => setHold(true)} onTouchEnd={() => setTimeout(() => setHold(false), 2500)}>
      <button className="sl-arrow l" onClick={() => go(-1)} aria-label="Previous"><Icon n="chevR" size={20} style={{ transform: 'scaleX(-1)' }} /></button>
      <div className="slider-track" ref={r}>{children}</div>
      <button className="sl-arrow r" onClick={() => go(1)} aria-label="Next"><Icon n="chevR" size={20} /></button>
    </div>
  )
}
