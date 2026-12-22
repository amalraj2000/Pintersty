import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import YtFrame from './YtFrame.jsx'
import { Icon, Social } from './Icons.jsx'
import { parseVideo } from '../data/video.js'
import { settings } from '../data/products.js'
import { safeHref } from '../data/safeUrl.js'

const showCount = () => (typeof window !== 'undefined' && window.matchMedia?.('(max-width:767px)').matches ? 3 : 5) // tiles on screen

// one tile; memoised so tiles already on screen are never re-rendered while the strip glides (only the one entering is created)
const Tile = memo(function Tile({ p, v }) {
  const vr = useRef(null)
  // React does not reliably put the `muted` attribute on a <video>, and without it browsers refuse to autoplay: set it by hand and keep trying to start
  useEffect(() => {
    const el = vr.current
    if (!el) return
    el.muted = true; el.defaultMuted = true
    const go = () => { el.muted = true; el.play().catch(() => {}) }
    go()
    el.addEventListener('canplay', go); el.addEventListener('stalled', go); el.addEventListener('pause', go)
    return () => { el.removeEventListener('canplay', go); el.removeEventListener('stalled', go); el.removeEventListener('pause', go) }
  }, [v])
  return (
    <Link draggable={false} to={`/products/${p.handle}`} aria-label={v ? `Watch video: ${p.name}` : p.name} className="watch-tile">
      {v && v.kind === 'file'
        ? <video ref={vr} src={v.src} muted loop playsInline autoPlay preload="auto" disablePictureInPicture />
        : <>
            <img src={(v && v.poster) || p.image} alt="" loading="eager" decoding="async" draggable={false} referrerPolicy="no-referrer" />
            {v && v.tile && <YtFrame className="crop" src={v.tile} title="" tabIndex={-1} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" onLoad={(e) => { const f = e.currentTarget; setTimeout(() => f.classList.add('ready'), 1800) }} />}
          </>}
      <span className="watch-ic" aria-hidden="true">{Social.Instagram}</span>
    </Link>
  )
})

// a curved strip of the product videos (and product photos until more videos exist); loops forever, drag to slide, tap a tile to open the product
export default function WatchShop({ products }) {
  const real = products.map((p) => ({ p, v: parseVideo(p.video) })).filter((x) => x.v)
  // until more products have a video, product photos fill the strip as placeholders (tap = open that product)
  const base0 = [...real, ...products.filter((p) => !parseVideo(p.video) && p.image).map((p) => ({ p, v: null }))]
  // always enough tiles to loop forever, even with only a few products (the list is repeated)
  const reps = base0.length ? Math.max(1, Math.ceil(12 / base0.length)) : 1
  const vids = Array.from({ length: reps }, (_, r) => base0.map((x) => ({ ...x, copy: r }))).flat()
  const [show, setShow] = useState(showCount)
  const [base, setBase] = useState(0)
  const strip = useRef(null)
  const paintRef = useRef(() => {})
  const baseRef = useRef(0) // the base the DOM currently shows
  const len = vids.length
  const n = Math.min(show, len)
  const many = len > n + 3
  useEffect(() => { const f = () => setShow(showCount()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  // One continuous glide. Every frame each tile is placed from its position on screen and clipped to the matching slice of ONE curve,
  // so the curve stays fixed to the screen while the pictures flow through it.
  useEffect(() => {
    const box = strip.current
    if (!box || !len) return
    let SPEED = 90
    const A = 14, GAP = 6 // curve depth (% of tile height), gap (px), speed (px per second)
    let W = 0, pitch = 0, W0 = 0, pos = 0, last = 0, raf = 0, vis = true, curBase = 0
    let drag = false, lx = 0, vel = 0, moved = 0 // cursor / finger dragging
    const size = () => {
      W0 = box.clientWidth; W = (W0 - (n - 1) * GAP) / n; pitch = W + GAP
      box.style.height = Math.round(W * 1.25) + 'px'
      paint()
    }
    const paint = () => {
      const f = pos - baseRef.current // distance from the tile order that is actually on screen (React may commit a frame later)
      const kids = box.children, off = many ? 1 : 0
      for (let i = 0; i < kids.length; i++) {
        const el = kids[i], j = i - off
        const x = (j - (many ? f : 0)) * pitch
        const ul = (2 * x) / W0 - 1, ur = (2 * (x + W)) / W0 - 1
        const tl = Math.max(0, A * (1 - ul * ul)), tr = Math.max(0, A * (1 - ur * ur))
        el.style.width = W + 'px'
        el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`
        el.style.clipPath = `polygon(0 ${tl.toFixed(2)}%,100% ${tr.toFixed(2)}%,100% ${(100 - tr).toFixed(2)}%,0 ${(100 - tl).toFixed(2)}%)`
      }
    }
    paintRef.current = paint
    let dtS = 0.016 // smoothed frame time, so one slow frame does not make the glide stutter
    const tick = (t) => {
      raf = requestAnimationFrame(tick)
      if (!last) last = t
      dtS += (Math.min(0.05, (t - last) / 1000) - dtS) * 0.2; const dt = dtS; last = t
      if (!many || !vis || document.hidden) return
      if (!drag) {
        vel *= Math.pow(0.04, dt) // a flick keeps gliding, then eases back to the normal speed
        pos += ((SPEED + vel) * dt) / pitch
      }
      const b = Math.floor(pos)
      if (b !== curBase) { curBase = b; setBase(b) }
      paint()
    }
    const down = (e) => { if (!many || (e.pointerType === 'mouse' && e.button !== 0)) return; drag = true; lx = e.clientX; vel = 0; moved = 0; box.classList.add('dragging') }
    const move = (e) => {
      if (!drag) return
      const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx)
      if (moved > 4 && !box.hasPointerCapture?.(e.pointerId)) { try { box.setPointerCapture(e.pointerId) } catch { /* ignore */ } }
      pos -= dx / pitch; vel = -dx * 60 // px per second, used for the flick
      const b = Math.floor(pos)
      if (b !== curBase) { curBase = b; setBase(b) }
      paint()
    }
    const up = () => { if (!drag) return; drag = false; box.classList.remove('dragging'); vel = Math.max(-900, Math.min(900, vel)) }
    const click = (e) => { if (moved > 4) { e.preventDefault(); e.stopPropagation(); moved = 0 } } // a drag is not a click on a product
    box.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    box.addEventListener('click', click, true)
    size()
    const ro = new ResizeObserver(size); ro.observe(box)
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; last = 0 }); io.observe(box)
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) SPEED = 0
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      box.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); box.removeEventListener('click', click, true)
    }
  }, [n, len, many])
  // new tiles get their position before the browser paints (no one-frame flash at the corner)
  useLayoutEffect(() => { baseRef.current = base; paintRef.current() }, [base, n, many])
  if (!len || settings.watchShopOn === false) return null // switched off in Admin → Settings
  const view = Array.from({ length: n + 3 }, (_, k) => ({ ...vids[(((base + k - 1) % len) + len) % len], slot: k - 1 })).slice(0, many ? n + 3 : n + 1).filter((x, k) => many || x.slot >= 0)
  return (
    <section className="container section watch">
      <div className="watch-head">
        <h2 className="page-h">Watch &amp; Shop</h2>
        {settings.instagram && <a className="btn ghost watch-more" href={safeHref(settings.instagram)} target="_blank" rel="noopener noreferrer">Visit More <Icon n="chevR" size={16} sw={2.4} /></a>}
      </div>
      <div className="watch-strip" ref={strip}>
        {view.map(({ p, v, copy }) => <Tile key={`${p.id}-${copy}`} p={p} v={v} />)}
      </div>
    </section>
  )
}
