import { metaFor } from '../data/seoShared.js'
import { usePageSeo } from '../seo.jsx'
import { useState } from 'react'
import { Reveal } from '../components/hooks.jsx'
import { Link, useParams } from 'react-router-dom'
import { settings } from '../data/products.js'
import { usePosts, postDate } from '../data/posts.js'
import { showcasePhotos } from '../data/images.js'
import { Icon, Social } from '../components/Icons.jsx'

const store = () => settings.storeName || 'Pinterstey'
const mailOf = () => settings.email || 'hello@pintersty.com'

function Hero({ kicker, title, lead }) {
  return (
    <header className="st-hero">
      {kicker && <span className="st-kicker">{kicker}</span>}
      <h1 className="page-h">{title}</h1>
      {lead && <p className="st-lead">{lead}</p>}
    </header>
  )
}

function StaticPage({ kicker, title, lead, children }) {
  return (
    <section className="container section st">
      <div className="narrow">
        <Hero kicker={kicker} title={title} lead={lead} />
        <div className="prose card">{children}</div>
      </div>
    </section>
  )
}

export function About() {
  const values = [
    { ic: 'heart', t: 'Picked with love', d: 'Every item is chosen by hand, so you only see things we would happily gift ourselves.' },
    { ic: 'gift', t: 'Made for gifting', d: 'Cute stationery, plushies and little treats that are ready to wrap and share.' },
    { ic: 'shield', t: 'Easy and safe', d: 'Secure checkout, friendly support and simple returns if something is not right.' },
  ]
  const tiles = ['pens', 'stickers', 'plushie', 'tumbler']
  return (
    <section className="container section st">
      <Hero kicker="About us" title="A little more about us" lead={`${store()} is a happy place for thoughtful gifts, cute stationery and little things that make everyday life brighter.`} />
      <div className="st-values">
        {values.map((v, i) => (
          <Reveal className="st-value card" key={v.t} dir={i === 0 ? 'left' : i === 2 ? 'right' : 'up'} delay={i * 110}>
            <span className="st-ic"><Icon n={v.ic} size={26} sw={1.8} /></span>
            <div className="st-vt"><h3>{v.t}</h3><p>{v.d}</p></div>
          </Reveal>
        ))}
      </div>
      <div className="st-tiles">
        {tiles.map((k, i) => <Reveal className="st-tile" key={k} dir="zoom" delay={i * 100}><img src={showcasePhotos[k]} alt="" loading="lazy" /></Reveal>)}
      </div>
      <Reveal className="st-cta card" dir="zoom">
        <h2>Ready to find something lovely?</h2>
        <Link className="btn" to="/collections/all">Start shopping <Icon n="arrow" size={18} sw={2.2} /></Link>
      </Reveal>
    </section>
  )
}

export function Contact() {
  const [f, setF] = useState({ name: '', email: '', msg: '' })
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const mail = mailOf()
  const waRaw = String(settings.whatsapp || '').replace(/\D/g, '')
  const wa = waRaw.length === 10 ? '91' + waRaw : waRaw // assume India when the country code is missing
  const body = () => `Hi ${store()} team,\n\n${f.msg}\n\n— ${f.name}${f.email ? ` (${f.email})` : ''}`
  const submit = (e) => {
    e.preventDefault()
    window.location.href = `mailto:${mail}?subject=${encodeURIComponent(`Message from ${f.name}`)}&body=${encodeURIComponent(body())}`
    setSent(true)
  }
  const showPhone = settings.phone && String(settings.phone).replace(/\D/g, '').slice(-10) !== waRaw.slice(-10)
  const cards = [
    showPhone && { ic: <Icon n="headphones" size={24} sw={1.8} />, t: 'Phone', d: settings.phone, href: `tel:${settings.phone}` },
    { ic: <Icon n="mail" size={24} sw={1.8} />, t: 'Email', d: mail, href: `mailto:${mail}` },
    wa && { ic: <Icon n="chat" size={24} sw={1.8} />, t: 'WhatsApp', d: `+${wa}`, href: `https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${store()}! 👋 I'd like some help.`)}` },
    settings.instagram && { ic: Social.Instagram, t: 'Instagram', d: 'Follow us', href: settings.instagram },
  ].filter(Boolean)
  return (
    <section className="container section st">
      <Hero kicker="Contact" title="Let’s Talk" lead="Questions about an order or a gift? Send us a message and we will get back to you soon." />
      <div className="st-cards">
        {cards.map((c) => (
          <a key={c.t} className="st-contact card" href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
            <span className="st-ic">{c.ic}</span>
            <span className="st-ct"><b>{c.t}</b><span>{c.d}</span></span>
          </a>
        ))}
      </div>
      <form className="st-form card" onSubmit={submit}>
        <h2>Send us a message</h2>
        <div className="st-row">
          <label>Name<input required value={f.name} onChange={set('name')} placeholder="Your name" autoComplete="name" /></label>
          <label>Email<input required type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></label>
        </div>
        <label>Message<textarea required rows={5} value={f.msg} onChange={set('msg')} placeholder="How can we help?" /></label>
        <button className="btn big" type="submit">Send message <Icon n="arrow" size={18} sw={2.2} /></button>
        {sent && <p className="st-ok"><Icon n="check" size={16} sw={2.6} /> Your email app should open with the message ready. Just press send.</p>}
      </form>
    </section>
  )
}

const FAQS = [
  { g: 'Shopping', items: [
    ['How do I place an order?', 'Add your favourites to the bag, then head to checkout and enter your delivery details.'],
    ['Are the products in stock?', 'Anything shown on the site is available. Sold out items are clearly marked.'],
    ['Do you do gift orders?', 'Yes. Add a gift note at checkout and we will pack your order with extra care.'],
  ] },
  { g: 'Payment', items: [
    ['Which payment methods do you accept?', 'We accept UPI, cards, net banking and cash on delivery where available.'],
    ['Is my payment secure?', 'Yes. Payments are processed over an encrypted, secure connection.'],
  ] },
  { g: 'Orders & Returns', items: [
    ['How can I track my order?', 'Log in and open My orders in your account to see the status of every order.'],
    ['What if my item arrives damaged?', 'Message us with a photo within 48 hours of delivery and we will make it right.'],
    ['How can I contact support?', null],
  ] },
]

export function FAQ() {
  const mail = mailOf()
  return (
    <section className="container section st">
      <div className="narrow">
        <Hero kicker="Help" title="Frequently asked questions" lead="Quick answers to the things we get asked most." />
        {FAQS.map((grp) => (
          <Reveal className="st-group" key={grp.g}>
            <h2>{grp.g}</h2>
            {grp.items.map(([q, a], i) => (
              <details className="faq" key={q} style={{ '--i': i }}>
                <summary>{q}</summary>
                {a ? <p>{a}</p> : <p>Email us at <a href={`mailto:${mail}`}>{mail}</a> and include your order number if you have one.</p>}
              </details>
            ))}
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function Policy() {
  const { kind } = useParams()
  const mail = mailOf()
  const titles = { shipping: 'Shipping policy', returns: 'Returns and refunds', privacy: 'Privacy policy', terms: 'Terms of service' }
  const free = Number(settings.freeShip)
  const copy = {
    shipping: [
      ['Delivery', 'We pack and dispatch orders within a few working days. You will get a tracking update once your parcel is on its way.'],
      ['Shipping charges', free ? `Orders above ₹${free.toLocaleString('en-IN')} ship free. A small fee applies to smaller orders and is shown at checkout.` : 'Shipping charges, if any, are shown at checkout before you pay.'],
    ],
    returns: [
      ['Returns', 'If something is damaged, wrong or not as described, tell us within 48 hours of delivery with a photo.'],
      ['Refunds', 'Once approved, we will send a replacement or refund to your original payment method.'],
    ],
    privacy: [
      ['What we collect', 'Only the details needed to process and deliver your order, such as your name, address, email and phone number.'],
      ['How we use it', 'We never sell your data. It is used only to fulfil orders and to reply to you.'],
    ],
    terms: [
      ['Using the store', 'By placing an order you agree to provide accurate details and to pay for the items you buy.'],
      ['Changes', 'Prices and availability may change. We may update these terms from time to time.'],
    ],
  }
  const secs = copy[kind] || []
  return (
    <StaticPage kicker="Policies" title={titles[kind] || 'Store policy'}>
      {secs.map(([h, p], i) => <Reveal key={h} className="pol-sec" dir="left" delay={i * 120}><h2>{h}</h2><p>{p}</p></Reveal>)}
      <Reveal className="pol-sec pol-contact" dir="up" delay={secs.length * 120}><p>For questions about this policy or an order, contact us at <a href={`mailto:${mail}`}>{mail}</a>.</p></Reveal>
    </StaticPage>
  )
}

export function Blog() {
  const posts = usePosts()
  return (
    <section className="container section st">
      <Hero kicker="Blog" title="The Pinterstey Journal" lead="Gift ideas, cute desk setups and journaling tips." />
      {posts === null ? <div className="posts">{[0, 1, 2].map((i) => <div key={i} className="post card sk-post" aria-hidden="true" />)}</div>
        : !posts.length ? <p className="muted center" style={{ padding: '40px 0' }}>New stories are on the way. Check back soon.</p>
        : (
          <div className="posts">
            {posts.map((post) => (
              <Link className="post card" key={post.id} to={`/blog/${post.slug}`}>
                <div className="post-art">{post.image ? <img src={post.image} alt="" loading="lazy" /> : post.emoji || '📝'}</div>
                <div className="post-b">
                  <small>{postDate(post.date)}</small>
                  <h2>{post.title}</h2>
                  {post.excerpt && <p className="post-ex">{post.excerpt}</p>}
                  <span className="link">Read more <Icon n="arrow" size={15} sw={2.2} /></span>
                </div>
              </Link>
            ))}
          </div>
        )}
    </section>
  )
}

export function BlogPost() {
  const { slug } = useParams()
  const posts = usePosts()
  usePageSeo(posts === null ? null : metaFor({ path: '/blog/' + slug, base: window.location.origin, post: posts.find((item) => item.slug === slug) || null, settings }))
  if (posts === null) return <section className="container section st"><div className="narrow"><div className="post card sk-post" aria-hidden="true" /></div></section>
  const post = posts.find((item) => item.slug === slug)
  if (!post) return <NotFound />
  return (
    <article className="container section st">
      <div className="narrow">
        <Link className="st-back" to="/blog"><Icon n="chevL" size={16} sw={2.2} /> The Journal</Link>
        <h1 className="page-h">{post.title}</h1>
        <p className="muted st-date">{postDate(post.date)}</p>
        <div className="post-art wide">{post.image ? <img src={post.image} alt={post.title} /> : post.emoji || '📝'}</div>
        <div className="prose card">{post.body.split(/\n\s*\n|\n/).filter((t) => t.trim()).map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
      </div>
    </article>
  )
}

export function NotFound() {
  return (
    <section className="container section center st">
      <div className="nf">
        <i className="nf-sp s1">✦</i><i className="nf-sp s2">♥</i><i className="nf-sp s3">✦</i><i className="nf-sp s4">♥</i>
        <div className="nf-stage" aria-hidden="true">
          <span className="nf-num">4<b>0</b>4</span>
          <div className="nf-cart">
            <svg viewBox="0 0 240 170" width="100%" height="100%">
              <g className="nf-box">
                <rect x="96" y="40" width="46" height="40" rx="8" fill="#ffd1e6" stroke="#e6287c" strokeWidth="4" />
                <path d="M119 40v40M96 58h46" stroke="#e6287c" strokeWidth="4" />
                <path d="M119 40c-8-14-24-6-14 0M119 40c8-14 24-6 14 0" fill="none" stroke="#e6287c" strokeWidth="4" strokeLinecap="round" />
                <text x="119" y="74" textAnchor="middle" fontSize="20" fontWeight="700" fill="#e6287c" fontFamily="Fredoka, sans-serif">?</text>
              </g>
              <path d="M18 24h30l22 92h112l22-64H58" fill="#fff0f6" stroke="#e6287c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M96 52l6 64M124 52l3 64M152 52l-1 64M64 84h138M72 112h122" stroke="#f7b3d1" strokeWidth="4" strokeLinecap="round" />
              <path d="M18 24h30l22 92h112l22-64H58" fill="none" stroke="#e6287c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <g className="nf-wheel" style={{ transformOrigin: '84px 142px' }}><circle cx="84" cy="142" r="13" fill="#fff" stroke="#e6287c" strokeWidth="7" /><path d="M84 132v20M74 142h20" stroke="#e6287c" strokeWidth="3.5" strokeLinecap="round" /></g>
              <g className="nf-wheel" style={{ transformOrigin: '166px 142px' }}><circle cx="166" cy="142" r="13" fill="#fff" stroke="#e6287c" strokeWidth="7" /><path d="M166 132v20M156 142h20" stroke="#e6287c" strokeWidth="3.5" strokeLinecap="round" /></g>
            </svg>
          </div>
          <span className="nf-shadow" />
        </div>
        <h1 className="nf-h">Oops, this cart came back empty!</h1>
        <div className="nf-btns">
          <Link className="btn big" to="/">Back to the shop</Link>
        </div>
      </div>
    </section>
  )
}
