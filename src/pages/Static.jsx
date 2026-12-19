import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { posts, settings } from '../data/products.js'
import { Icon, Social } from '../components/Icons.jsx'

function StaticPage({ title, children }) {
  return (
    <section className="container section">
      <div className="narrow">
        <h1 className="page-h">{title}</h1>
        <div className="prose">{children}</div>
      </div>
    </section>
  )
}

export function About() {
  return <StaticPage title="A little more about us"><p>Pintersty is a happy place for thoughtful gifts, cute stationery and little things that make everyday life brighter.</p><p>We pick every item with care, so you can find something lovely for yourself or someone you love.</p></StaticPage>
}

export function Contact() {
  const [f, setF] = useState({ name: '', email: '', topic: 'Order help', order: '', msg: '' })
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const mail = settings.email || 'hello@pintersty.com'
  const waRaw = String(settings.whatsapp || '').replace(/\D/g, '')
  const wa = waRaw.length === 10 ? '91' + waRaw : waRaw // assume India when the country code is missing
  const body = () => `Hi ${settings.storeName || 'Pintersty'} team,\n\n${f.msg}\n\n— ${f.name}${f.email ? ` (${f.email})` : ''}${f.order ? `\nOrder: ${f.order}` : ''}`
  const submit = (e) => {
    e.preventDefault()
    window.location.href = `mailto:${mail}?subject=${encodeURIComponent(`[${f.topic}] ${f.name}`)}&body=${encodeURIComponent(body())}`
    setSent(true)
  }
  const cards = [
    { ic: <Icon n="mail" size={26} sw={1.8} />, t: 'Email us', d: mail, href: `mailto:${mail}` },
    wa && { ic: <Icon n="chat" size={26} sw={1.8} />, t: 'WhatsApp', d: `+${wa}`, href: `https://wa.me/${wa}` },
    settings.instagram && { ic: Social.Instagram, t: 'Instagram', d: '@pinterstey_official', href: settings.instagram },
    settings.phone && String(settings.phone).replace(/\D/g, '').slice(-10) !== waRaw.slice(-10) && { ic: <Icon n="headphones" size={26} sw={1.8} />, t: 'Call us', d: settings.phone, href: `tel:${settings.phone}` },
  ].filter(Boolean)
  const topics = ['Order help', 'Product question', 'Returns', 'Gifting', 'Other']
  return (
    <section className="ct">
      <div className="container">
        <header className="ct-hero">
          <span className="ct-script">say hello</span>
          <h1 className="page-h">Drop us a note</h1>
        </header>

        <form className="ct-card2" onSubmit={submit}>
          <img className="ct-stamp" src="/icon-512.png" alt="" width="84" height="84" />
          <div className="ct-postmark" aria-hidden="true"><span>Pintersty</span><span>with love</span></div>
          <div className="ct-to"><small>To</small><b>{settings.storeName || 'Pintersty'}</b><span>{mail}</span></div>

          <div className="ct-topics" role="radiogroup" aria-label="Topic">
            {topics.map((t) => (
              <button type="button" key={t} role="radio" aria-checked={f.topic === t} className={f.topic === t ? 'on' : ''} onClick={() => setF((x) => ({ ...x, topic: t }))}>{t}</button>
            ))}
          </div>

          <div className="ct-from">
            <label><span>From</span><input required value={f.name} onChange={set('name')} placeholder="your name" autoComplete="name" /></label>
            <label><span>Email</span><input required type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></label>
            <label><span>Order</span><input value={f.order} onChange={set('order')} placeholder="PT-1234 (if any)" /></label>
          </div>

          <textarea className="ct-paper" required rows={6} value={f.msg} onChange={set('msg')} placeholder="Dear Pintersty…" aria-label="Message" />

          <div className="ct-foot">
            <button className="btn ct-send" type="submit">Send note <Icon n="arrow" size={18} sw={2.2} /></button>
            {sent && <p className="ct-ok"><Icon n="check" size={16} sw={2.6} /> Your email app should open with the note ready. Just press send.</p>}
          </div>
        </form>

        <p className="ct-or">or reach us straight away</p>
        <div className="ct-stickers">
          {cards.map((c, i) => (
            <a key={c.t} className="ct-sticker" style={{ '--r': ['-2.5deg', '2deg', '-1.5deg', '2.5deg'][i % 4] }} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
              <span className="ct-ic">{c.ic}</span>
              <span className="ct-t"><b>{c.t}</b><span className="ct-d">{c.d}</span></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

export function FAQ() {
  return <StaticPage title="Frequently asked questions"><details className="faq"><summary>How can I track my order?</summary><p>Use the Track Order page with the order number from your confirmation.</p></details><details className="faq"><summary>How can I contact support?</summary><p>Email us at <a href="mailto:hello@pintersty.com">hello@pintersty.com</a> and include your order number if you have one.</p></details></StaticPage>
}

export function Policy() {
  const { kind } = useParams()
  const titles = { shipping: 'Shipping policy', returns: 'Returns and refunds', privacy: 'Privacy policy', terms: 'Terms of service' }
  return <StaticPage title={titles[kind] || 'Store policy'}><p>For questions about this policy or an order, contact us at <a href="mailto:hello@pintersty.com">hello@pintersty.com</a>.</p></StaticPage>
}

export function Blog() {
  return <section className="container section"><h1 className="page-h">The Pintersty Journal</h1><div className="posts">{posts.map((post) => <Link className="post card" key={post.slug} to={`/blog/${post.slug}`}><div className="post-art">{post.emoji}</div><h2>{post.title}</h2><small className="muted">{post.date}</small></Link>)}</div></section>
}

export function BlogPost() {
  const { slug } = useParams()
  const post = posts.find((item) => item.slug === slug)
  if (!post) return <NotFound />
  return <article className="container section"><div className="narrow"><Link className="muted" to="/blog">← The Journal</Link><h1 className="page-h" style={{ marginTop: 18 }}>{post.title}</h1><p className="muted">{post.date}</p><div className="post-art wide">{post.emoji}</div><div className="prose">{post.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div></div></article>
}

export function NotFound() {
  return <section className="container section center"><h1 className="page-h">Oops, we couldn’t find that page</h1><p className="muted">The page may have moved, or the link may be out of date.</p><Link className="btn" to="/">Back to the shop</Link></section>
}
