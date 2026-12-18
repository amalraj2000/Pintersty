import { useState } from 'react'
import { Link } from 'react-router-dom'
import Slider from './Slider.jsx'
<<<<<<< HEAD
import ProductCard, { FCard } from './ProductCard.jsx'
import { Reveal, Counter } from './hooks.jsx'
import { Icon, Quote } from './Icons.jsx'
import { categoryImg } from '../data/images.js'
import { categories, products, priceBands, money, testimonials, FREE_SHIP } from '../data/products.js'
=======
import ProductCard, { Art, FCard } from './ProductCard.jsx'
import { Reveal, Counter } from './hooks.jsx'
import { Icon, Quote } from './Icons.jsx'
import { LazyImage } from './Skeleton.jsx'
import { categoryImg, showcasePhotos } from '../data/images.js'
import { categories, products, priceBands, money, testimonials, FREE_SHIP, settings } from '../data/products.js'
>>>>>>> development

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
      <Slider className="frow">{list.map((p, i) => <FCard key={p.id} p={p} delay={(i % 5) * 60} />)}</Slider>
    </section>
  )
}

const collection = [
  ['Drinkware & Kitchen', ['🥤', '🧋', '🍱'], '#d6ecff', '/collections/drinkware-kitchen'], ['Charms & Keychains', ['🔑', '🎀', '💗'], '#ffd9e6', '/collections/charms-keychains'],
  ['Soft Toys & Plushies', ['🧸', '🐰', '🐻'], '#e4dcff', '/collections/soft-toys-plushies'], ['Cute Stationery', ['✏️', '📒', '🖍️'], '#fde2e8', '/collections/cute-stationery'],
  ['Flowers & Pots', ['🌷', '🌼', '🌵'], '#d9f3e4', '/collections/flowers-pots'], ['Gifts & Surprises', ['🎁', '🎀', '📦'], '#ffe9c7', '/collections/gifts-surprises'],
  ['Home & Room Decor', ['🕯️', '🛋️', '💡'], '#fff3bf', '/collections/home-room-decor'], ['Toys & Fun', ['🎲', '🍡', '🧩'], '#ffd0d6', '/collections/toys-fun'],
  ['Beauty & Fashion', ['💄', '👜', '🪞'], '#fde9c9', '/collections/beauty-fashion'], ['Tech Accessories', ['🎧', '📱', '🔌'], '#d8e8ff', '/collections/tech-accessories'],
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
<<<<<<< HEAD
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
=======
  const c = categories.find((x) => x.slug === tab) || categories[0]
  const tabProducts = products.filter((p) => p.category === c.slug)
  return (
    <section className="container sec">
      <Head title="Explore Premium Picks" />
      <div className="ptabs">{categories.map((x) => <button key={x.slug} className={x.slug === tab ? 'on' : ''} onClick={() => setTab(x.slug)}>{x.name}</button>)}</div>
      <div key={tab} className="fadein">
        <Slider>
          {c.subs.map((s, i) => {
            const sample = tabProducts[i % Math.max(1, tabProducts.length)]
            return (
              <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`} className="sub-tile">
                <div className="sub-img">
                  {sample ? <Art p={sample} /> : <LazyImage src={categoryImg(c.slug)} alt={s} className="sub-photo" />}
                </div>
                <b>{s}</b>
              </Link>
            )
          })}
>>>>>>> development
        </Slider>
      </div>
    </section>
  )
}

export function WayToCute() {
  const items = priceBands.map((n) => ({ n, p: [...products].filter((p) => p.price <= n).sort((a, b) => b.price - a.price)[0] || products[0] }))
  return (
    <section className="container sec">
      <Head title="Pick Your Budget" />
      <Slider>
        {items.map(({ n, p }, i) => (
          <Reveal key={n} delay={i * 70} className="wtc">
            <Link to={`/collections/under-${n}`}>
<<<<<<< HEAD
              <div className="wtc-img" style={{ background: `radial-gradient(circle at 30% 22%, #fff9 0, transparent 55%), ${p.bg}` }}>
                <span>{p.emoji}</span>
                <div className="wtc-ov"><em>{p.name}</em><span className="ring"><Icon n="arrow" size={20} sw={1.8} /></span></div>
              </div>
              <b>Under {n}</b>
=======
              <div className="wtc-img">
                <Art p={p} />
                <div className="wtc-ov"><em>{p.name}</em><span className="ring"><Icon n="arrow" size={20} sw={1.8} /></span></div>
              </div>
              <b>Under ₹{n}</b>
>>>>>>> development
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
      <Head title="Kind Words From Our Pouch Pals" center />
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

<<<<<<< HEAD
const reels = [['🛍️', 'POV: your everyday tote bag', '#ffd9e6'], ['🧱', 'Tiny blocks, big fun', '#d9f3d0'], ['📿', 'Bracelet making ASMR', '#e8e8f4'], ['📔', 'Journal with me', '#d8e8ff'], ['🧸', 'Plushie unboxing', '#ffe9c7'], ['🍓', 'Strawberry haul', '#ffd0d6']]
=======
const reels = [
  [showcasePhotos.bag, 'POV: your everyday tote bag'],
  [showcasePhotos.squishy, 'Squishy desk buddies'],
  [showcasePhotos.charm, 'Pearl & ribbon charms'],
  [showcasePhotos.pens, 'Journal with me'],
  [showcasePhotos.plushie, 'Plushie unboxing'],
  [showcasePhotos.tumbler, 'Pastel tumbler haul'],
]
>>>>>>> development
export function Reel() {
  return (
    <section className="reel-sec">
      <div className="container center">
        <Reveal><h2 className="reel-h">Pintersty Moments</h2><p className="reel-p">Peek at what is new in our little world and shop the finds you love.</p>
<<<<<<< HEAD
          <a href="#" className="visit">Follow us <Icon n="chevR" size={14} sw={2} /></a></Reveal>
      </div>
      <div className="reel-wrap"><div className="reel-strip">
        {reels.map(([e, t, bg], i) => (
          <Link to="/collections/all" key={t} className="reel" style={{ background: bg }}>
            <span className="reel-e" style={{ animationDelay: i * 0.3 + 's' }}>{e}</span><em>{t}</em><span className="play">▶</span>
=======
          {settings.instagram ? <a href={settings.instagram} target="_blank" rel="noopener noreferrer" className="visit">Follow us <Icon n="chevR" size={14} sw={2} /></a> : <Link to="/collections/all" className="visit">Explore drops <Icon n="chevR" size={14} sw={2} /></Link>}</Reveal>
      </div>
      <div className="reel-wrap"><div className="reel-strip">
        {reels.map(([photo, t]) => (
          <Link to="/collections/all" key={t} className="reel reel-photo">
            <LazyImage src={photo} alt={t} className="reel-img" />
            <div className="reel-scrim" aria-hidden="true" />
            <em>{t}</em><span className="play">▶</span>
>>>>>>> development
          </Link>
        ))}
      </div></div>
    </section>
  )
}

<<<<<<< HEAD
const spaces = [['Cute, Curated', '🏪', 'linear-gradient(160deg,#8ec5ff,#f7c9dd)'], ['Small Finds, Big Smiles', '🛍️', 'linear-gradient(160deg,#dfe8f0,#c7d5e6)'], ['Desk Dreams', '📚', 'linear-gradient(160deg,#ffd9a8,#f7b5c8)']]
=======
const spaces = [
  ['Cute, Curated', showcasePhotos.desk],
  ['Small Finds, Big Smiles', showcasePhotos.gifts],
  ['Desk Dreams', showcasePhotos.cozy],
]
>>>>>>> development
export function StepInto() {
  return (
    <section className="container sec step">
      <Reveal dir="left" className="step-copy">
        <h2>Meet the<br />Pintersty World</h2>
        <p>Every gift tells a story. We hand-pick playful stationery, plushies, charms and cosy decor so you always find something that feels made just for you.</p>
      </Reveal>
      <Slider className="step-slider">
<<<<<<< HEAD
        {spaces.map(([t, e, bg]) => (
          <Link to="/about" key={t} className="space" style={{ background: bg }}>
            <span className="space-e">{e}</span>
=======
        {spaces.map(([t, photo]) => (
          <Link to="/about" key={t} className="space">
            <LazyImage src={photo} alt={t} className="space-img" />
>>>>>>> development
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

<<<<<<< HEAD
export function CatStrip() {
  return (
    <section className="container catstrip">
      <div className="cs-row">
        {categories.map((c, i) => (
          <Reveal key={c.slug} delay={i * 40} className="cs-item">
            <Link to={`/collections/${c.slug}`}><span className="cs-c" style={{ background: `radial-gradient(circle at 30% 25%, #fff 0, ${c.color} 70%)` }}>{categoryImg(c.slug) ? <img src={categoryImg(c.slug)} alt="" /> : c.emoji}</span><b>{c.name.replace(' & ', ' & ')}</b></Link>
          </Reveal>
        ))}
=======
const HIGHLIGHT_CIRCLES = [
  { label: 'New Drops ✨', to: '/collections/new-arrivals', photo: showcasePhotos.pens },
  { label: 'Die-Cut & Stickers 🎨', to: '/collections/cute-stationery', photo: showcasePhotos.stickers },
  { label: 'Cozy Lamps 💡', to: '/collections/home-room-decor', photo: showcasePhotos.lamp },
  { label: 'Unboxing 📦', to: '/collections/gifts-surprises', photo: showcasePhotos.blindbox },
  { label: 'Gift Bundles 🎁', to: '/collections/gift-picks', photo: showcasePhotos.gifts },
  { label: 'Soft Plushies 🧸', to: '/collections/soft-toys-plushies', photo: showcasePhotos.plushie },
  { label: 'Drinkware 🧋', to: '/collections/drinkware-kitchen', photo: showcasePhotos.tumbler },
  { label: 'Charms & Bows 🎀', to: '/collections/charms-keychains', photo: showcasePhotos.charm },
  { label: 'Flowers & Pots 🌷', to: '/collections/flowers-pots', photo: showcasePhotos.tulip },
  { label: 'Beauty & Bags 💄', to: '/collections/beauty-fashion', photo: showcasePhotos.beauty },
  { label: 'Tech Cuties 🎧', to: '/collections/tech-accessories', photo: showcasePhotos.squishy },
]

export function CatStrip() {
  const scrollRef = (dir) => (e) => {
    const row = e.currentTarget.parentElement?.querySelector('.cs-row')
    row?.scrollBy({ left: dir * 280, behavior: 'smooth' })
  }

  return (
    <section className="container catstrip" aria-label="Shop highlights">
      <div className="cs-wrap">
        <button type="button" className="cs-nav prev" onClick={scrollRef(-1)} aria-label="Scroll highlights left">
          <Icon n="chevL" size={16} sw={2.3} />
        </button>
        <div className="cs-row">
          {HIGHLIGHT_CIRCLES.map((item) => (
            <Link key={item.to} to={item.to} className="cs-item">
              <span className="cs-c">
                <span className="cs-in">
                  <LazyImage src={item.photo} alt={item.label} className="cs-img" eager />
                </span>
              </span>
              <b>{item.label}</b>
            </Link>
          ))}
        </div>
        <button type="button" className="cs-nav next" onClick={scrollRef(1)} aria-label="Scroll highlights right">
          <Icon n="chevR" size={16} sw={2.3} />
        </button>
>>>>>>> development
      </div>
    </section>
  )
}

export function FeaturedProducts() {
  const [cat, setCat] = useState('all')
  const base = products.filter((p) => p.popular || p.isNew)
  const list = (cat === 'all' ? base : products.filter((p) => p.category === cat)).slice(0, 10)
  return (
    <section className="container featured">
      <div className="chips">
        <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>All</button>
        {categories.map((c) => <button key={c.slug} className={cat === c.slug ? 'on' : ''} onClick={() => setCat(c.slug)}>{c.name}</button>)}
      </div>
      <div className="ft-head"><h2><span className="spark">✨</span> Weekly Curated Favorites</h2><Link to={cat === 'all' ? '/collections/popular' : `/collections/${cat}`} className="ft-all">View All ({cat === 'all' ? products.length : products.filter((p) => p.category === cat).length}) <Icon n="arrow" size={16} sw={2.4} style={{ transform: 'rotate(45deg)' }} /></Link></div>
      <div className="fgrid2" key={cat}>{list.map((p, i) => <FCard key={p.id} p={p} delay={(i % 5) * 60} />)}</div>
    </section>
  )
}

export function FeatureStrip() {
  const f = [['🚚', 'Free Shipping', `On orders above ₹${FREE_SHIP}`], ['↩️', 'Easy Returns', '7-day hassle-free returns'], ['🎁', 'Gift Ready', 'Cute packaging on request'], ['🔒', 'Secure & Reliable', 'Safe checkout every time'], ['💬', 'Friendly Support', 'We reply fast on WhatsApp']]
  return (
    <section className="container fstrip">
      {f.map(([e, t, d]) => <div key={t}><span>{e}</span><div><b>{t}</b><small>{d}</small></div></div>)}
    </section>
  )
}
