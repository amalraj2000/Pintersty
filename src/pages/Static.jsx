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
    { ic: <Icon n="mail" size={26} sw={1.8} />, t: 'Email us', d: mail, href: `mailto:${mail}`, note: 'We reply within 24 hours' },
    wa && { ic: <Icon n="chat" size={26} sw={1.8} />, t: 'WhatsApp', d: `+${wa}`, href: `https://wa.me/${wa}`, note: 'Quick help, 10am – 7pm' },
    settings.instagram && { ic: Social.Instagram, t: 'Instagram', d: '@pinterstey_official', href: settings.instagram, note: 'DM us anytime' },
    settings.phone && String(settings.phone).replace(/\D/g, '').slice(-10) !== waRaw.slice(-10) && { ic: <Icon n="headphones" size={26} sw={1.8} />, t: 'Call us', d: settings.phone, href: `tel:${settings.phone}`, note: 'Mon – Sat, 10am – 7pm' },
  ].filter(Boolean)
  return (
    <section className="ct">
      <div className="container">
        <header className="ct-hero">
          <span className="ct-eyebrow">Say hello</span>
          <h1 className="page-h">We’d love to hear from you <span aria-hidden="true">💌</span></h1>
          <p>Questions about an order, a gift idea or a product? Our little team is happy to help.</p>
        </header>
        <div className="ct-cards">
          {cards.map((c) => (
            <a key={c.t} className="ct-card" href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
              <span className="ct-ic">{c.ic}</span>
              <b>{c.t}</b><span className="ct-d">{/^[^@\s]+@[^@\s]+$/.test(c.d) ? <>{c.d.split('@')[0]}<wbr />@{c.d.split('@')[1]}</> : c.d}</span><small>{c.note}</small>
            </a>
          ))}
        </div>
        <div className="ct-grid">
          <form className="ct-form" onSubmit={submit}>
            <h2>Send us a message</h2>
            <div className="ct-row">
              <label><span>Your name</span><input required value={f.name} onChange={set('name')} placeholder="Priya" autoComplete="name" /></label>
              <label><span>Email</span><input required type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></label>
            </div>
            <div className="ct-row">
              <label><span>Topic</span>
                <select value={f.topic} onChange={set('topic')}>
                  {['Order help', 'Product question', 'Returns & refunds', 'Gifting / bulk orders', 'Something else'].map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label><span>Order ID <em>(optional)</em></span><input value={f.order} onChange={set('order')} placeholder="PT-1234" /></label>
            </div>
            <label><span>Message</span><textarea required rows={5} value={f.msg} onChange={set('msg')} placeholder="Tell us how we can help…" /></label>
            <button className="btn ct-send" type="submit">Send message <Icon n="arrow" size={18} sw={2.2} /></button>
            {sent && <p className="ct-ok"><Icon n="check" size={16} sw={2.6} /> Your email app should open with the message ready. Just press send.</p>}
          </form>
          <aside className="ct-side">
            <div className="ct-box">
              <h3>Good to know</h3>
              <ul>
                <li><Icon n="truck" size={20} sw={1.8} /><span><b>Same-day dispatch</b><small>Orders placed before 2pm</small></span></li>
                <li><Icon n="refresh" size={20} sw={1.8} /><span><b>Easy returns</b><small>See our <Link to="/policies/returns">return policy</Link></small></span></li>
                <li><Icon n="shield" size={20} sw={1.8} /><span><b>Secure checkout</b><small>COD and online payments</small></span></li>
              </ul>
              <Link to="/faq" className="ct-faq">Browse FAQs <Icon n="chevR" size={14} sw={2.4} /></Link>
            </div>
            {settings.address && <div className="ct-box"><h3>Find us</h3><p>{settings.address}</p></div>}
          </aside>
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
