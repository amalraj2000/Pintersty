import { useEffect, useRef, useState } from 'react'

export function useInView(opts = { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) {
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
  return <Tag ref={ref} className={`reveal from-${dir} ${seen ? 'in' : ''} ${className}`} style={delay ? { transitionDelay: delay + 'ms' } : undefined} {...rest}>{children}</Tag>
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

// Scroll-reveals the inner pages' blocks (shop, product, cart, account, blog…) without touching every component.
const AUTO = '.page-h,.coll-h,.ctool2,.pgrid>*,.pdp-gallery,.pdp-info>*,.card,.post,.dash-card,.dash-stats>*,.ocard,.line,.summary,.st-contact,.st-form,.auth-wrap,.track-hero,.empty,.related .pcard,.rev,.review'
export function useAutoReveal(key) {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ar-in'); io.unobserve(e.target) } }), { threshold: 0.08, rootMargin: '0px 0px -5% 0px' })
    const scan = () => document.querySelectorAll('main ' + AUTO.split(',').join(',main ')).forEach((el) => {
      if (el.dataset.ar || el.closest('.reveal,.modal,.drawer,.msearch,.skel-page') || el.classList.contains('reveal')) return
      el.dataset.ar = '1'
      el.classList.add('ar')
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0
      el.style.setProperty('--ard', Math.min(sib, 8) * 60 + 'ms')
      io.observe(el)
    })
    const ts = [60, 350, 900, 1800].map((t) => setTimeout(scan, t))
    return () => { ts.forEach(clearTimeout); io.disconnect() }
  }, [key])
}

// Click feedback everywhere: a soft ripple under the pointer, plus a heart burst on cart / wishlist actions.
const CLICKABLE = 'button,a,summary,[role="button"],.fcard,.pcard,.cc,.bud,.post,.st-contact,.ocard,label.radio,.dd-opt'
const BURST = '.fc-add,.pc-add,.pdp-add,.pc-heart,.pdp-wish,.qv-box .btn'
export function useClickFx() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const spawn = (cls, x, y, style = {}) => {
      const el = document.createElement('span')
      el.className = cls
      el.style.left = x + 'px'; el.style.top = y + 'px'
      Object.entries(style).forEach(([k, v]) => el.style.setProperty(k, v))
      document.body.appendChild(el)
      el.addEventListener('animationend', () => el.remove(), { once: true })
      setTimeout(() => el.remove(), 1400)
    }
    const onDown = (e) => {
      const t = e.target.closest?.(CLICKABLE)
      if (!t || t.disabled || t.closest('.admin, .msearch input')) return
      spawn('click-ripple', e.clientX, e.clientY)
      if (t.matches(BURST) || e.target.closest(BURST)) {
        for (let i = 0; i < 7; i++) {
          const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.6
          const d = 36 + Math.random() * 34
          spawn('click-heart', e.clientX, e.clientY, { '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d - 22 + 'px', '--s': 0.7 + Math.random() * 0.8, '--r': (Math.random() * 60 - 30) + 'deg' })
        }
      }
    }
    document.addEventListener('pointerdown', onDown, { passive: true })
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])
}
