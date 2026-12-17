import { Link } from 'react-router-dom'
import { Reveal } from './hooks.jsx'
import { Icon } from './Icons.jsx'
import { bannerImg } from '../data/images.js'

const Snow = ({ n = 22 }) => (
  <div className="snow" aria-hidden>{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 47) % 100}%`, top: `${(i * 29) % 85}%`, '--s': `${3 + (i % 4) * 2}px`, animationDelay: `${(i % 7) * 0.45}s` }} />)}</div>
)

export function Hero() {
  return (
    <section className="hero2">
      <div className="container hero2-in">
        <div className="hero2-copy">
          <h1>Cute Things…<span>Happier You! <i>💖</i></span></h1>
          <p>Handcrafted Korean diecuts &amp; adorable gifts to brighten your day.</p>
          <Link to="/collections/new-arrivals" className="shopnow">Explore New Arrivals <Icon n="arrow" size={18} sw={2.2} style={{ transform: 'rotate(45deg)' }} /></Link>
        </div>
        <div className={`hero2-art ${bannerImg('hero') ? 'has-img' : ''}`} aria-hidden>
          {bannerImg('hero') ? <img className="hero2-img" src={bannerImg('hero')} alt="" /> : <><span className="cat">🐱</span><span className="hrt">💖</span>
          <span className="pol p1">📖</span><span className="pol p2">🎁</span>
          <span className="burst"><small>Up to</small><b>50%</b><em>OFF</em></span>
          <span className="fl f1">🌸</span><span className="fl f2">🌸</span><span className="fl f3">🌷</span>
          <span className="hh h1">💗</span><span className="hh h2">💕</span><span className="hh h3">💗</span></>}
        </div>
      </div>
    </section>
  )
}

export function BannerToo({ to = '/collections/all' }) {
  return (
    <Link to={to} className="bn-too" aria-label="Gifts that say it for you">
      <div className="bn-too-title">Gifts that say it for you.</div>
      <span className="f f1">🌷</span><span className="f f2">🌷</span><span className="f f3">🐝</span><span className="f f4">🦋</span><span className="f f5">💗</span><span className="f f6">✨</span>
      <span className="bear l">🧸</span><span className="bear r">🧸</span>
    </Link>
  )
}

export function BannerBite({ to = '/collections/popular' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-bite">
      <div className="bn-copy"><h2>Sweet picks,<br />zero guilt.</h2><span className="bn-btn blue">Shop Now</span></div>
      <span className="mtn m1" /><span className="mtn m2" /><span className="mtn m3" />
      <span className="peng">🍰</span><span className="fl a">🍓</span><span className="fl b">🍬</span><span className="fl c">🍒</span><span className="fl d">🍭</span>
      <Snow n={26} />
    </Link></Reveal>
  )
}

export function BannerCool({ to = '/collections/home-room-decor' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-cool">
      <div className="bn-copy"><h2><span className="c1">Cosy corners.</span><span className="c2">Happy hearts.</span></h2><span className="bn-btn blue">SHOP NOW</span></div>
      <span className="cl a">☁️</span><span className="cl b">☁️</span><span className="cl c">☁️</span>
      <div className="cool-items" aria-hidden><span>🛋️</span><span>🪴</span><span>🕯️</span></div>
      <span className="pg a">🌷</span><span className="pg b">🕯️</span><span className="pg c">🧸</span>
    </Link></Reveal>
  )
}

export function BannerSmall({ to = '/collections/home-room-decor' }) {
  return (
    <Reveal className="container bn-wrap"><Link to={to} className="bn-small">
      <div className="small-items" aria-hidden><span>🪴</span><span>🖊️</span><span>🧸</span><span>🥤</span></div>
      <div className="bn-copy"><h2>Tiny treasures<br />for every day</h2><span className="bn-btn brown">Shop Now</span></div>
    </Link></Reveal>
  )
}
