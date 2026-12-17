import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from './hooks.jsx'
import { Icon } from './Icons.jsx'

const Snow = ({ n = 22 }) => (
  <div className="snow" aria-hidden>{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 47) % 100}%`, top: `${(i * 29) % 85}%`, '--s': `${3 + (i % 4) * 2}px`, animationDelay: `${(i % 7) * 0.45}s` }} />)}</div>
)

const slides = [
  { cls: 'h-xmas', a: 'Merry', b: 'Little Things', sub: 'A little magic in every gift', to: '/collections/gift-picks', art: ['🐘', '🎁', '🎄', '🎄', '🎁'] },
  { cls: 'h-cute', a: 'Hello,', b: 'Cuteness', sub: 'Kawaii stationery & gifts you’ll love', to: '/collections/new-arrivals', art: ['🧸', '🍓', '🎀', '🌷', '🍭'] },
]

export function Hero() {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  useEffect(() => { if (hold) return; const t = setInterval(() => setI((x) => (x + 1) % slides.length), 5500); return () => clearInterval(t) }, [hold])
  return (
    <section className="hero" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      {slides.map((s, k) => (
        <div key={k} className={`hero-slide ${s.cls} ${k === i ? 'on' : ''}`}>
          <Snow />
          <div className="hero-copy">
            <h1><span className="script w">{s.a}</span><span className="script y">{s.b}</span></h1>
            <p>{s.sub}</p>
            <Link to={s.to} className="cta-cream">Shop Now <Icon n="arrow" size={20} sw={2.4} style={{ transform: 'rotate(45deg)' }} /></Link>
          </div>
          <div className="hero-art" aria-hidden>
            <span className="m">{s.art[0]}</span><span className="o a">{s.art[1]}</span><span className="o b">{s.art[2]}</span><span className="o c">{s.art[3]}</span><span className="o d">{s.art[4]}</span>
          </div>
          <div className="clouds" aria-hidden />
        </div>
      ))}
      <div className="hero-dots">{slides.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} />)}</div>
    </section>
  )
}

export function BannerToo({ to = '/collections/all' }) {
  return (
    <Link to={to} className="bn-too" aria-label="Too cute to leave behind">
      <div className="bn-too-title">Too cute to leave behind.</div>
      <span className="f f1">🌷</span><span className="f f2">🌷</span><span className="f f3">🐝</span><span className="f f4">🦋</span><span className="f f5">💗</span><span className="f f6">✨</span>
      <span className="bear l">🧸</span><span className="bear r">🧸</span>
    </Link>
  )
}

export function BannerBite({ to = '/collections/popular' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-bite">
      <div className="bn-copy"><h2>A bite of<br />happiness.</h2><span className="bn-btn blue">Shop Now</span></div>
      <span className="mtn m1" /><span className="mtn m2" /><span className="mtn m3" />
      <span className="peng">🐧</span><span className="fl a">❄️</span><span className="fl b">❄️</span><span className="fl c">❄️</span><span className="fl d">❄️</span>
      <Snow n={26} />
    </Link></Reveal>
  )
}

export function BannerCool({ to = '/collections/under-249' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-cool">
      <div className="bn-copy"><h2><span className="c1">Stay cool.</span><span className="c2">Stay happy.</span></h2><span className="bn-btn blue">SHOP NOW</span></div>
      <span className="cl a">☁️</span><span className="cl b">☁️</span><span className="cl c">☁️</span>
      <div className="cool-items" aria-hidden><span>🧊</span><span>🐧</span><span>🧊</span></div>
      <span className="pg a">🐧</span><span className="pg b">🐧</span><span className="pg c">🐧</span>
    </Link></Reveal>
  )
}

export function BannerSmall({ to = '/collections/home-room-decor' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-small">
      <div className="small-items" aria-hidden><span>🪴</span><span>🖊️</span><span>🧸</span><span>🥤</span></div>
      <div className="bn-copy"><h2>Small thing<br />Big happiness</h2><span className="bn-btn brown">Shop Now</span></div>
    </Link></Reveal>
  )
}
