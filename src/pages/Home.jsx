import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import Slider from '../components/Slider.jsx'
import { Reveal, Counter } from '../components/hooks.jsx'
import { categories, products, priceBands, money, testimonials, reels } from '../data/products.js'

const slides = [
  { tag: 'Festive drop', title: ['Christmas', 'cuteness'], text: 'Stockings, stickers & surprise gifts', to: '/collections/gift-picks', cta: 'Shop gifts', emoji: ['🎄', '🎅', '⛄', '🎁', '⭐', '🧦'], bg: 'linear-gradient(120deg,#EE2761,#ff6a95)' },
  { tag: 'New & fresh', title: ['Cute things.', 'Big smiles.'], text: 'Kawaii stationery, desk corners & plushies', to: '/collections/new-arrivals', cta: 'Shop new arrivals', emoji: ['🍓', '🧸', '🎀', '✏️', '🍦', '🐰'], bg: 'linear-gradient(120deg,#EE2761,#f6577d)' },
  { tag: 'Under Rs. 99', title: ['Tiny prices,', 'huge joy'], text: 'Pens, erasers, keychains and more', to: '/collections/under-99', cta: 'Shop under 99', emoji: ['🖍️', '🐾', '💗', '🍭', '☁️', '🍡'], bg: 'linear-gradient(120deg,#d81b60,#EE2761)' },
]

function Hero() {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  useEffect(() => { if (hold) return; const t = setInterval(() => setI((x) => (x + 1) % slides.length), 5500); return () => clearInterval(t) }, [hold])
  return (
    <section className="hero" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      {slides.map((s, k) => (
        <div key={k} className={`slide ${k === i ? 'on' : ''}`} style={{ background: s.bg }}>
          <div className="container slide-in">
            <div className="slide-text">
              <span className="pill">{s.tag}</span>
              <h1>{s.title[0]}<br />{s.title[1]}</h1>
              <p>{s.text}</p>
              <Link to={s.to} className="btn white">{s.cta}</Link>
            </div>
            <div className="slide-art" aria-hidden>{s.emoji.map((e, n) => <span key={n} style={{ animationDelay: n * 0.25 + 's' }}>{e}</span>)}</div>
          </div>
        </div>
      ))}
      <button className="arrow l" onClick={() => setI((i + slides.length - 1) % slides.length)} aria-label="Previous">‹</button>
      <button className="arrow r" onClick={() => setI((i + 1) % slides.length)} aria-label="Next">›</button>
      <div className="dots">{slides.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} />)}</div>
    </section>
  )
}

const collection = [
  ['Kawaii Stationery', '✏️', '#ffd6e8', '/collections/kawaii-stationery'], ['Christmas', '🎄', '#d9f3e4', '/collections/gift-picks'],
  ['Pens & Pencils', '🖊️', '#ffe9c7', '/search?q=pen'], ['Pencil Cases', '👝', '#e4dcff', '/search?q=case'],
  ['Makeup Pouch', '💄', '#ffd0d6', '/collections/makeup'], ['Journaling Supplies', '📓', '#d6ecff', '/search?q=diary'],
  ['Sling & School Bags', '🎒', '#fff3bf', '/collections/essentials'], ['Bottles & Tumblers', '🧋', '#d9f3e4', '/search?q=mug'],
  ['Lunch Boxes', '🍱', '#ffd6e8', '/search?q=lunch'], ['Lamps & Fans', '💡', '#ffe9c7', '/search?q=lamp'],
  ['Gift Boxes', '🎁', '#e4dcff', '/collections/gift-picks'], ['Diaries & Journals', '📔', '#d6ecff', '/search?q=diary'],
]

function Explore() {
  const [tab, setTab] = useState(categories[0].slug)
  const c = categories.find((x) => x.slug === tab)
  return (
    <section className="explore">
      <div className="container">
        <Reveal><div className="explore-h"><span className="teddy big" aria-hidden>🧸</span><h2>Explore Premium Picks</h2></div></Reveal>
        <div className="tabs">{categories.map((x) => <button key={x.slug} className={x.slug === tab ? 'on' : ''} onClick={() => setTab(x.slug)}>{x.name}</button>)}</div>
        <div className="explore-body" key={tab}>
          <div className="subs">{c.subs.map((s, i) => <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`} style={{ animationDelay: i * 60 + 'ms', background: c.color }}>{s}</Link>)}</div>
          <Slider>{products.filter((p) => p.category === tab).map((p) => <div className="slide-card" key={p.id}><ProductCard p={p} /></div>)}</Slider>
        </div>
      </div>
    </section>
  )
}

const Promo = ({ to, title, text, cta, emoji, alt }) => (
  <Reveal className="container section-sm"><Link to={to} className={`promo ${alt ? 'alt' : ''}`}><span className="promo-e l" aria-hidden>{emoji[0]}</span><div><h2>{title}</h2><p>{text}</p><span className="btn white">{cta}</span></div><span className="promo-e r" aria-hidden>{emoji[1]}</span></Link></Reveal>
)

function Popular() {
  const [tab, setTab] = useState('all')
  const pop = products.filter((p) => p.popular)
  const tabs = categories.filter((c) => pop.some((p) => p.category === c.slug))
  const list = tab === 'all' ? pop : pop.filter((p) => p.category === tab)
  return (
    <section className="container section">
      <div className="sec-h"><h2>Popular Picks</h2><Link to="/collections/popular">View all →</Link></div>
      <div className="tabs flat"><button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All</button>{tabs.map((c) => <button key={c.slug} className={tab === c.slug ? 'on' : ''} onClick={() => setTab(c.slug)}>{c.name}</button>)}</div>
      <div className="grid" key={tab}>{list.slice(0, 8).map((p, i) => <ProductCard key={p.id} p={p} delay={i * 60} />)}</div>
    </section>
  )
}

function Testimonials() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % testimonials.length), 4500); return () => clearInterval(t) }, [])
  return (
    <section className="testi">
      <div className="container testi-in">
        <Reveal dir="left" className="testi-mascot"><span className="teddy big" aria-hidden>🧸</span><span className="hearts" aria-hidden><i>💗</i><i>💗</i><i>💗</i></span></Reveal>
        <div>
          <Reveal><h2>Loved by happy customers</h2></Reveal>
          <div className="testi-cards">
            {testimonials.map(([n, c, t], k) => (
              <blockquote key={n} className={k === i ? 'on' : ''}><div className="stars">★★★★★</div><p>“{t}”</p><footer><b>{n}</b> · {c}</footer></blockquote>
            ))}
          </div>
          <div className="dots dark">{testimonials.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} />)}</div>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />

      <section className="container section">
        <Reveal><div className="sec-h center-h"><h2>Our Collection</h2></div></Reveal>
        <div className="tiles">
          {collection.map(([n, e, bg, to], i) => (
            <Reveal key={n} delay={(i % 6) * 70}><Link to={to} className="tile"><span style={{ background: bg }}>{e}</span><b>{n}</b></Link></Reveal>
          ))}
        </div>
      </section>

      <Explore />

      <Promo to="/collections/new-arrivals" title="Fresh off the shelf" text="Brand-new cuties just landed." cta="Shop new arrivals" emoji={['🍓', '🧁']} />

      <section className="container section">
        <div className="sec-h"><h2>New Arrivals</h2><Link to="/collections/new-arrivals">View all →</Link></div>
        <Slider>{products.filter((p) => p.isNew).map((p) => <div className="slide-card" key={p.id}><ProductCard p={p} /></div>)}</Slider>
      </section>

      <Promo to="/collections/popular" title="Everyone’s favourites" text="See what’s trending this week." cta="Shop trending" emoji={['🔥', '💖']} alt />

      <Popular />

      <section className="container section">
        <Reveal><div className="sec-h center-h"><h2>Way To Cute</h2></div></Reveal>
        <div className="bands">
          {priceBands.map((n, i) => <Reveal key={n} delay={i * 70}><Link to={`/collections/under-${n}`}><small>Under</small><b>{money(n).replace('.00', '')}</b><span className="bob">➜</span></Link></Reveal>)}
        </div>
      </section>

      <Testimonials />

      <section className="container section">
        <Reveal><div className="sec-h"><h2>Shop the Reel</h2><a href="#">@pintersty ↗</a></div></Reveal>
        <Slider>{reels.map(([e, t, bg], i) => <Link to="/collections/all" className="reel" key={t} style={{ background: bg }}><span className="play">▶</span><span className="reel-e" style={{ animationDelay: i * 0.3 + 's' }}>{e}</span><b>{t}</b></Link>)}</Slider>
      </section>

      <section className="container section-sm">
        <div className="banner-list">
          {[['Stationery', 'Pens, diaries & more', '/collections/kawaii-stationery', '✏️', '#ffd6e8'], ['Plush & toys', 'Huggable happiness', '/collections/toys-collectibles', '🧸', '#e4dcff'], ['Cozy corner', 'Candles & blankets', '/collections/cozy-essentials', '🕯️', '#fff3bf']].map(([t, d, to, e, bg], i) => (
            <Reveal key={t} delay={i * 100}><Link to={to} className="bn" style={{ background: bg }}><div><h3>{t}</h3><p>{d}</p><span className="link">Shop now →</span></div><span className="bn-e">{e}</span></Link></Reveal>
          ))}
        </div>
      </section>

      <section className="counters">
        <div className="container counters-in">
          {[['Happy Customers', 100000], ['Our Orders', 200000], ['Our Products', 3000], ['Our Outlets', 2, '']].map(([l, n, s]) => <div key={l}><b><Counter to={n} suffix={s ?? '+'} /></b><span>{l}</span></div>)}
        </div>
      </section>

      <Promo to="/collections/gift-picks" title="Gifts that say “I get you” 🎁" text="Hand-picked presents for every budget." cta="Explore gifts" emoji={['🎀', '🎁']} />
    </>
  )
}
