import { useState } from 'react'
import { Link } from 'react-router-dom'
import Slider from './Slider.jsx'
import ProductCard from './ProductCard.jsx'
import { Reveal, Counter } from './hooks.jsx'
import { Icon, Quote } from './Icons.jsx'
import { categories, products, priceBands, money, testimonials } from '../data/products.js'

export function Head({ title, to, mascot, center }) {
  return (
    <Reveal className={`head ${center ? 'center' : ''}`}>
      <h2>{title}</h2>
      {to && <Link to={to} className="viewall">View All</Link>}
      {mascot && <span className="mascot" aria-hidden>{mascot}</span>}
    </Reveal>
  )
}

export function ProductRow({ title, to, list }) {
  return (
    <section className="container sec">
      <Head title={title} to={to} />
      <Slider>{list.map((p) => <div className="sl-card" key={p.id}><ProductCard p={p} /></div>)}</Slider>
    </section>
  )
}

const collection = [
  ['Kawaii Stationery', ['✏️', '📒', '🖍️'], '#ffd9e6', '/collections/kawaii-stationery'], ['CHRISTMAS', ['🎄', '🎅', '🎁'], '#ffd0d6', '/collections/gift-picks'],
  ['Pen & Pencils', ['🖊️', '✏️', '🖋️'], '#fde2e8', '/search?q=pen'], ['Pencil Cases', ['👝', '🍓', '✨'], '#fde9c9', '/search?q=case'],
  ['Makeup Pouch', ['👜', '💄', '🎀'], '#e1f1d9', '/collections/makeup'], ['Journaling Supplies', ['📓', '🌸', '📎'], '#d8e8ff', '/search?q=diary'],
  ['Sling & School Bags', ['🎒', '👛', '🧷'], '#fff2b8', '/collections/essentials'], ['Bottles & Tumblers', ['🧋', '🥤', '🍼'], '#e8dcff', '/search?q=mug'],
  ['Lunch Boxes', ['🍱', '🥢', '🍙'], '#ffe3d0', '/search?q=lunch'], ['Lamps & Fan', ['💡', '🌀', '🌙'], '#d9f3e4', '/search?q=lamp'],
  ['Storage box & Gift box', ['🎁', '📦', '🎀'], '#ffd9e6', '/collections/gift-picks'], ['Diaries & Journals', ['📔', '🍑', '🖊️'], '#fde2e8', '/search?q=diary'],
]

export function OurCollection() {
  return (
    <section className="container sec">
      <Head title="Our Collection" />
      <Slider>
        {collection.map(([n, [a, b, c], bg, to], i) => (
          <Reveal key={n} delay={(i % 5) * 70} className="col-tile">
            <Link to={to} aria-label={n}>
              <div className="col-img" style={{ background: `radial-gradient(circle at 30% 22%, #fff9 0, transparent 55%), ${bg}` }}>
                <span className="e main">{a}</span><span className="e s1">{b}</span><span className="e s2">{c}</span>
              </div>
              <span className="col-arrow"><Icon n="arrow" size={20} sw={2} /></span>
              <b>{n}</b>
            </Link>
          </Reveal>
        ))}
      </Slider>
    </section>
  )
}

const subEmoji = { 'Diaries & Journals': '📔', Stickers: '⭐', Pens: '🖊️', Pencils: '✏️', Erasers: '🧽', Highlighters: '🖍️', 'Sticky Notes': '🗒️', 'Pencil Cases': '👝', 'Desk Organizers': '🗄️', 'Pen Holders': '🥤', 'Phone Holders': '📱', 'Desk Lamps': '💡', 'Piggy Banks': '🐷', Backpacks: '🎒', 'Tote Bags': '👜', 'Sling Bags': '👛', Wallets: '👛', 'Coffee Mugs': '☕', 'Lunch Boxes': '🍱', Plushies: '🧸', 'Blind Boxes': '🎁', 'Slime & Squishy': '🍡', 'Board Games': '🎲', 'Lip Care': '💄', 'Face Tools': '🪞', Scrunchies: '🎀', Mirrors: '🪞', Keychains: '🔑', 'Bag Charms': '🎀', 'Phone Charms': '📿', 'Jewelry Boxes': '💍', Candles: '🕯️', 'Hot Water Bags': '♨️', 'Hand Fans': '🌸', Blankets: '🛋️' }
const pastel = ['#ffd9e6', '#fde9c9', '#fff2b8', '#e1f1d9', '#d8e8ff', '#e8dcff']

export function Explore() {
  const [tab, setTab] = useState(categories[0].slug)
  const c = categories.find((x) => x.slug === tab)
  return (
    <section className="container sec">
      <Head title="Explore Premium Picks" mascot="🐹" />
      <div className="ptabs">{categories.map((x) => <button key={x.slug} className={x.slug === tab ? 'on' : ''} onClick={() => setTab(x.slug)}>{x.name}</button>)}</div>
      <div key={tab} className="fadein">
        <Slider>
          {c.subs.map((s, i) => (
            <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`} className="sub-tile">
              <div className="sub-img" style={{ background: `radial-gradient(circle at 30% 22%, #fff9 0, transparent 55%), ${pastel[i % 6]}` }}><span>{subEmoji[s] || c.emoji}</span><i>{subEmoji[s] || c.emoji}</i></div>
              <b>{s}</b>
            </Link>
          ))}
        </Slider>
      </div>
    </section>
  )
}

export function WayToCute() {
  const items = priceBands.map((n) => ({ n, p: [...products].filter((p) => p.price <= n).sort((a, b) => b.price - a.price)[0] || products[0] }))
  return (
    <section className="container sec">
      <Head title="Way To Cute" />
      <Slider>
        {items.map(({ n, p }, i) => (
          <Reveal key={n} delay={i * 70} className="wtc">
            <Link to={`/collections/under-${n}`}>
              <div className="wtc-img" style={{ background: `radial-gradient(circle at 30% 22%, #fff9 0, transparent 55%), ${p.bg}` }}>
                <span>{p.emoji}</span>
                <div className="wtc-ov"><em>{p.name}</em><span className="ring"><Icon n="arrow" size={20} sw={1.8} /></span></div>
              </div>
              <b>Under {n}</b>
            </Link>
          </Reveal>
        ))}
      </Slider>
    </section>
  )
}

const people = [['👩', '#ffe0ec'], ['👧', '#dff1ff'], ['🧑', '#e6f6dc'], ['👩‍🦱', '#fff0c8']]
export function ClientSays() {
  return (
    <section className="container sec">
      <Head title="What Our Client Says" center mascot="🧸" />
      <Slider>
        {testimonials.map(([n, c, t], i) => (
          <Reveal key={n} delay={i * 80} className="say">
            <div className="say-img" style={{ background: people[i][1] }}><span>{people[i][0]}</span></div>
            <div className="say-body">
              <h4>{n}</h4>
              <p>{t}</p>
              <small className="five">5.0 stars</small>
              <div className="stars">{'★★★★★'}</div>
            </div>
            <span className="say-q"><Quote /></span>
          </Reveal>
        ))}
      </Slider>
    </section>
  )
}

const reels = [['🛍️', 'POV: your everyday tote bag', '#ffd9e6'], ['🧱', 'Tiny blocks, big fun', '#d9f3d0'], ['📿', 'Bracelet making ASMR', '#e8e8f4'], ['📔', 'Journal with me', '#d8e8ff'], ['🧸', 'Plushie unboxing', '#ffe9c7'], ['🍓', 'Strawberry haul', '#ffd0d6']]
export function Reel() {
  return (
    <section className="reel-sec">
      <div className="container center">
        <Reveal><h2 className="reel-h">Shop The Reel</h2><p className="reel-p">Discover our viral instagram finds. Watch the reels and shop your favourites!</p>
          <a href="#" className="visit">Visit More <Icon n="chevR" size={14} sw={2} /></a></Reveal>
      </div>
      <div className="reel-wrap"><div className="reel-strip">
        {reels.map(([e, t, bg], i) => (
          <Link to="/collections/all" key={t} className="reel" style={{ background: bg }}>
            <span className="reel-e" style={{ animationDelay: i * 0.3 + 's' }}>{e}</span><em>{t}</em><span className="play">▶</span>
          </Link>
        ))}
      </div></div>
    </section>
  )
}

const spaces = [['A Little World Of Kawaii', '🏪', 'linear-gradient(160deg,#8ec5ff,#f7c9dd)'], ['Tiny Finds Big Smiles', '🛍️', 'linear-gradient(160deg,#dfe8f0,#c7d5e6)'], ['Stationery Heaven', '📚', 'linear-gradient(160deg,#ffd9a8,#f7b5c8)']]
export function StepInto() {
  return (
    <section className="container sec step">
      <Reveal dir="left" className="step-copy">
        <h2>Step into<br />Our Space</h2>
        <p>Where every find feels a little special! From dreamy stationery and stylish accessories to fun gifts and playful treasures, Pintersty brings you a colourful mix of Japanese and Korean-inspired goodies.</p>
      </Reveal>
      <Slider className="step-slider">
        {spaces.map(([t, e, bg]) => (
          <Link to="/about" key={t} className="space" style={{ background: bg }}>
            <span className="space-e">{e}</span>
            <div className="space-ov"><h3>{t}</h3><Icon n="arrow" size={38} sw={1.6} /></div>
          </Link>
        ))}
      </Slider>
    </section>
  )
}

export function Counters() {
  return (
    <section className="counters">
      <div className="container counters-in">
        {[['Happy Customers', 100000], ['Our Orders', 200000], ['Our Products', 3000], ['Our Outlet', 2]].map(([l, n]) => <div key={l}><span>{l}</span><b><Counter to={n} suffix="" /></b></div>)}
      </div>
    </section>
  )
}

export function TrustStrip() {
  return (
    <section className="container sec-sm">
      <Reveal className="trust">
        <span className="spark a">✦</span><span className="spark b">★</span>
        {[['💎', 'Premium quality products'], ['🎁', 'Authentic Kawaii Vibes'], ['🧺', 'Hand Picked with care'], ['📦', 'Unique Collections']].map(([e, t]) => <div key={t}><i>{e}</i><span>{t}</span></div>)}
      </Reveal>
    </section>
  )
}
