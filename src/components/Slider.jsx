import { useRef } from 'react'
import { Icon } from './Icons.jsx'
export default function Slider({ children, className = '' }) {
  const r = useRef(null)
  const go = (d) => r.current.scrollBy({ left: d * r.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className={`slider ${className}`}>
      <button className="sl-arrow l" onClick={() => go(-1)} aria-label="Previous"><Icon n="chevR" size={20} style={{ transform: 'scaleX(-1)' }} /></button>
      <div className="slider-track" ref={r}>{children}</div>
      <button className="sl-arrow r" onClick={() => go(1)} aria-label="Next"><Icon n="chevR" size={20} /></button>
    </div>
  )
}
