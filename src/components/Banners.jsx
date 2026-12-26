import { safeHref } from '../data/safeUrl.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from './hooks.jsx'
import { Icon } from './Icons.jsx'
import { LazyImage } from './Skeleton.jsx'
import { bannerImg } from '../data/images.js'
import { defaultSettings, settings } from '../data/products.js'
import { isXmasSeason, withSeasonal, XMAS_ID, NEWYEAR_ID } from '../data/season.js'


export function Hero() {
  // the Christmas slide is a normal editable slide (admin → Site settings → Banners); it only shows from 1 to 31 December
  const raw = Array.isArray(settings?.banners) && settings.banners.length ? settings.banners : defaultSettings.banners
  const season = isXmasSeason()
  const all = withSeasonal(raw).filter((b) => b.active !== false && (b.id !== XMAS_ID || season))
  const slides = all.length ? all : defaultSettings.banners
  const [idx, setIdx] = useState(0)
  const drag = useRef({ x: 0, y: 0, on: false, moved: false })
  const [failed, setFailed] = useState({})
  // only the banner on screen loads first; the others are fetched a few seconds later (they are stacked on top of each other, so the browser would otherwise download all of them at once and slow the first screen)
  const [warm, setWarm] = useState(false)
  useEffect(() => { const t = setTimeout(() => setWarm(true), 3000); return () => clearTimeout(t) }, [])

  useEffect(() => {
    if (idx >= slides.length) setIdx(0)
  }, [slides.length, idx])

  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length)
  const next = () => setIdx((i) => (i + 1) % slides.length)

  return (
    <section
      className="hero2"
      aria-label="Featured promotions"
    >
      <div className="container">
        {/* manual only: swipe / drag left or right, use the arrows or the dots (no auto-advance) */}
        <div
          className="hero-carousel"
          onPointerDown={(e) => { if (e.button !== 0) return; drag.current = { x: e.clientX, y: e.clientY, on: true, moved: false } }}
          onPointerUp={(e) => {
            const d = drag.current
            if (!d.on) return
            d.on = false
            const dx = e.clientX - d.x, dy = e.clientY - d.y
            if (slides.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) { d.moved = true; dx < 0 ? next() : prev() }
          }}
          onPointerCancel={() => { drag.current.on = false }}
          onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false } }}
          onDragStart={(e) => e.preventDefault()}
        >
          {slides.map((b, i) => {
            const src = !failed[b.id || i] && (warm || i === 0 || i === idx) ? bannerImg(b.image) : ''
            const active = i === idx
            return (
              <div
                key={b.id || i}
                className={`hero-banner-slide ${active ? 'on' : ''}${b.id === XMAS_ID ? ' xmas' : b.id === NEWYEAR_ID ? ' newyear' : ''}${b.imageOnly ? ' img-only' : ''}`}
                aria-hidden={!active}
              >
                {src && (
                  <LazyImage
                    className="hero-banner-bg"
                    src={src}
                    alt={b.title || 'Pinterstey collection banner'}
                    eager={i === 0 || active}
                    onError={() => setFailed((f) => ({ ...f, [b.id || i]: true }))}
                  />
                )}
                {b.imageOnly && <Link className="hero-full-link" tabIndex={active ? 0 : -1} aria-label={b.title || 'Shop now'} to={/^\/(?!\/)/.test(b.ctaLink || '') ? b.ctaLink : '/collections/new-arrivals'} />}
                {b.badge && !b.imageOnly && <span className="hero-burst" aria-hidden={!active}><b>{b.badge}</b></span>}
                {b.id === XMAS_ID && <span className="xmas-snow" aria-hidden="true" />}
                <div className="hero-banner-scrim" aria-hidden="true" />
                <div className="hero-glass-panel">
                  {i === 0 ? <h1>{b.title}</h1> : <h2>{b.title}</h2>}
                  {b.subtitle && <p>{b.subtitle}</p>}
                  <Link to={/^\/(?!\/)/.test(b.ctaLink || '') ? b.ctaLink : '/collections/new-arrivals'} className="shopnow">
                    {b.ctaText || 'Explore New Arrivals'}
                    <Icon n="arrow" size={17} sw={2.2} style={{ transform: 'rotate(45deg)' }} />
                  </Link>
                </div>
              </div>
            )
          })}

          {slides.length > 1 && (
            <>
              <button type="button" className="hero-nav prev" onClick={prev} aria-label="Previous banner">
                <Icon n="chevL" size={20} sw={2.2} />
              </button>
              <button type="button" className="hero-nav next" onClick={next} aria-label="Next banner">
                <Icon n="chevR" size={20} sw={2.2} />
              </button>
              <div className="hero-dots2" role="tablist" aria-label="Banner slides">
                {slides.map((b, i) => (
                  <button
                    key={b.id || i}
                    type="button"
                    role="tab"
                    aria-selected={i === idx}
                    aria-label={`Slide ${i + 1}: ${b.title}`}
                    className={i === idx ? 'on' : ''}
                    onClick={() => setIdx(i)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function PhotoBanner({ to, imgKey, title, subtitle, cta = 'Shop Now', badge, cls = '', imageOnly = false }) {
  const external = /^https?:\/\//.test(to || '')
  const Wrap = external ? 'a' : Link
  const wrapProps = external ? { href: safeHref(to, '/'), target: '_blank', rel: 'noopener noreferrer' } : { to: to || '/' }
  const [err, setErr] = useState(false)
  const src = !err ? bannerImg(imgKey) : ''
  return (
    <Reveal className="container bn-wrap">
      <Wrap {...wrapProps} className={`real-bn ${cls}${imageOnly ? ' img-only' : ''}`} aria-label={imageOnly ? title : undefined}>
        {src && (
          <LazyImage
            src={src}
            alt={title}
            className="real-bn-img"
            onError={() => setErr(true)}
          />
        )}
        {!imageOnly && <div className="real-bn-scrim" aria-hidden="true" />}
        <div className="real-bn-glass">
          {badge && <span className="hero-kicker">{badge}</span>}
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
          <span className="shopnow sm">
            {cta} <Icon n="arrow" size={16} sw={2.2} style={{ transform: 'rotate(45deg)' }} />
          </span>
        </div>
      </Wrap>
    </Reveal>
  )
}

// the two home-page promo banners are edited in admin (Site settings > Banners); the defaults live in seed.js
const promo = (n) => {
  const p = Array.isArray(settings?.promos) && settings.promos[n] ? settings.promos[n] : defaultSettings.promos[n]
  return { ...defaultSettings.promos[n], ...p }
}

export function BannerToo() {
  const p = promo(0)
  if (p.active === false) return null
  return <PhotoBanner to={p.ctaLink} imgKey={p.image} badge={p.badge} title={p.title} subtitle={p.subtitle} cta={p.ctaText} cls="bn-gifts" imageOnly={!!p.imageOnly} />
}

export function BannerBite({ to = '/collections/popular' }) {
  return (
    <PhotoBanner
      to={to}
      imgKey="hero-plushie"
      badge="Customer Favorites"
      title="Sweet picks, happy hearts."
      subtitle="Ultra-soft plushies and charming desk essentials made to spark joy."
      cta="Shop Favorites"
      cls="bn-plush"
    />
  )
}

export function BannerCool() {
  const p = promo(1)
  if (p.active === false) return null
  return <PhotoBanner to={p.ctaLink} imgKey={p.image} badge={p.badge} title={p.title} subtitle={p.subtitle} cta={p.ctaText} cls="bn-cozy" imageOnly={!!p.imageOnly} />
}

export function BannerSmall({ to = '/collections/home-room-decor' }) {
  return (
    <PhotoBanner
      to={to}
      imgKey="hero-desk"
      badge="Everyday Joy"
      title="Tiny treasures for every day."
      subtitle="Handpicked Korean stationery and cute desk companions."
      cta="Shop Now"
    />
  )
}
