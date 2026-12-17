import { useRef } from 'react'
// horizontal scroll-snap row with arrow buttons
export default function Slider({ children }) {
  const r = useRef(null)
  const go = (d) => r.current.scrollBy({ left: d * r.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <div className="slider">
      <button className="arrow l" onClick={() => go(-1)} aria-label="Previous">‹</button>
      <div className="slider-track" ref={r}>{children}</div>
      <button className="arrow r" onClick={() => go(1)} aria-label="Next">›</button>
    </div>
  )
}
