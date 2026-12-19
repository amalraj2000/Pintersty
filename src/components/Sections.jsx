import { Link } from 'react-router-dom'
import Slider from './Slider.jsx'
import { Art, FCard } from './ProductCard.jsx'
import { Reveal } from './hooks.jsx'
import { Icon, Quote } from './Icons.jsx'
import { LazyImage } from './Skeleton.jsx'
import { categoryImg } from '../data/images.js'
import { categories, products, priceBands, testimonials, FREE_SHIP, settings } from '../data/products.js'

export function SectionHead({ icon, title, to, center }) {
  return (
    <Reveal className={`sh ${center ? 'center' : ''}`}>
      <h2>{icon && <Icon n={icon} size={26} sw={1.8} className="sh-ic" />}{title}</h2>
      {to && <Link to={to} className="sh-all">View All <Icon n="arrow" size={16} sw={2.2} /></Link>}
    </Reveal>
  )
}

// round category buttons: the photo set in admin (Categories → Image), else our default photo
export function CatCircles() {
  const list = categories.filter((c) => !c.status || c.status === 'active')
  return (
    <section className="container hs-cats" aria-label="Shop by category">
      <div className="cc-row">
        {list.map((c, i) => (
          <Reveal key={c.slug} dir="zoom" delay={Math.min(i, 8) * 70} className="cc-w"><Link to={`/collections/${c.slug}`} className="cc">
            <span className="cc-ic"><LazyImage src={c.image || categoryImg(c.slug)} alt="" eager={i < 8} /></span>
            <b>{c.name}</b>
          </Link></Reveal>
        ))}
      </div>
    </section>
  )
}

export function ProductSection({ title, to, list, icon = 'star', count = 10, panel = false }) {
  const items = list.slice(0, count)
  if (!items.length) return null
  return (
    <section className={`container hs-prod ${panel ? 'is-panel' : ''}`}>
      <SectionHead icon={icon} title={title} to={to} />
      <div className="fgrid">{items.map((p, i) => <FCard key={p.id} p={p} delay={(i % 5) * 60} eager={i < 5} />)}</div>
    </section>
  )
}

export function TrustStrip() {
  const items = [['truck', 'Free Shipping', `Orders above ₹${FREE_SHIP}`], ['refresh', 'Easy Returns', '7-day hassle-free'], ['basket', settings.codEnabled ? 'Cash on Delivery' : 'Prepaid Checkout', 'Pay the way you like'], ['gift', 'Gift Ready', 'Cute packaging on request'], ['shield', 'Secure & Reliable', 'Safe checkout every time'], ['chat', 'Friendly Support', 'We reply fast on WhatsApp']]
  return (
    <section className="container hs-trust" aria-label="Why shop with us">
      {items.map(([icon, t, d], i) => <Reveal key={t} dir="zoom" delay={i * 80}><i><Icon n={icon} size={22} sw={1.7} /></i><span><b>{t}</b><small>{d}</small></span></Reveal>)}
    </section>
  )
}

export function Budget() {
  const items = priceBands.map((n) => ({ n, p: [...products].filter((p) => p.price <= n).sort((a, b) => b.price - a.price)[0] || products[0] }))
  return (
    <section className="container hs-budget">
      <SectionHead icon="tag" title="Pick Your Budget" />
      <Slider>
        {items.map(({ n, p }) => (
          <Link key={n} to={`/collections/under-${n}`} className="bud">
            <span className="bud-img"><Art p={p} /></span>
            <b>Under ₹{n}</b>
          </Link>
        ))}
      </Slider>
    </section>
  )
}

export function Reviews() {
  return (
    <section className="container hs-rev">
      <SectionHead icon="heart" title="Kind Words From Our Pouch Pals" center />
      <div className="rev-row">
        {testimonials.map(([n, c, t], i) => (
          <Reveal key={n} className="rv" dir={i === 0 ? 'left' : i === 2 ? 'right' : 'up'} delay={i * 90}>
            <span className="rv-q"><Quote /></span>
            <p>{t}</p>
            <div className="rv-by"><span className="rv-av">{n[0]}</span><div><b>{n}</b><span className="rv-stars">★★★★★</span></div></div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
