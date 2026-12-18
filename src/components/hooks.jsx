import { useEffect, useRef, useState } from 'react'

<<<<<<< HEAD
export function useInView(opts = { threshold: 0.15 }) {
=======
export function useInView(opts = { threshold: 0.01, rootMargin: '160px 0px' }) {
>>>>>>> development
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, opts)
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return [ref, seen]
}

export function Reveal({ children, as: Tag = 'div', dir = 'up', delay = 0, className = '', ...rest }) {
  const [ref, seen] = useInView()
  return <Tag ref={ref} className={`reveal from-${dir} ${seen ? 'in' : ''} ${className}`} style={{ transitionDelay: delay + 'ms' }} {...rest}>{children}</Tag>
}

export function Counter({ to, suffix = '+' }) {
  const [ref, seen] = useInView()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    let raf, t0
    const step = (t) => { t0 ??= t; const k = Math.min(1, (t - t0) / 1600); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [seen, to])
  return <span ref={ref}>{n}{suffix}</span>
}

export function Marquee({ items, icon = '🧸' }) {
  const row = [...items, ...items, ...items, ...items]
  return (
    <div className="marquee"><div className="marquee-track">{[0, 1].map((k) => <div key={k} className="marquee-row" aria-hidden={k === 1}>{row.map((t, i) => <span key={i}>{t}<i>{icon}</i></span>)}</div>)}</div></div>
  )
}
