import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { posts, FREE_SHIP, SHIP_FEE } from '../data/products.js'
import { showcasePhotos } from '../data/images.js'
import { LazyImage } from '../components/Skeleton.jsx'

const BLOG_PHOTOS = {
  'cute-desk-setup': showcasePhotos.desk,
  'gift-guide-under-499': showcasePhotos.gifts,
  'journaling-for-beginners': showcasePhotos.pens,
}

const Page = ({ title, children }) => <div className="container section narrow prose"><h1 className="page-h">{title}</h1>{children}</div>

export const About = () => (
  <Page title="Our story">
    <p>Pintersty started with a simple idea: <b>every gift tells a story</b>. We collect the cutest stationery, desk-corner treasures, plushies and cozy things — and bring them to people who love small joys.</p>
    <p>Whether you're treating yourself or surprising a friend, we pack each order with care (and a little extra sparkle).</p>
    <Link to="/collections/all" className="btn">Shop the collection</Link>
  </Page>
)

export function Contact() {
  const [sent, setSent] = useState(false)
  return (
    <Page title="Contact us">
      <p>Questions about an order or a product? We usually reply within a day.</p>
      {sent ? <p><b>Thanks! 💗 We'll be in touch soon.</b></p> : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
          <input required placeholder="Your name" /><input type="email" required placeholder="Email" /><textarea required rows={5} placeholder="How can we help?" />
          <button className="btn">Send message</button>
        </form>
      )}
    </Page>
  )
}

const getFaqs = () => [
  ['How long does delivery take?', 'Most orders arrive in 3–7 business days across India.'],
  ['Is shipping free?', `Yes, on orders above ₹${FREE_SHIP}. Otherwise a flat ₹${SHIP_FEE} applies.`],
  ['Are orders gift wrapped?', 'Every order is packed carefully in cute pastel-safe packaging ready for gifting.'],
  ['Can I return an item?', 'Yes, within 7 days of delivery if unused and in original packaging.'],
  ['How do I track my order?', 'Use the Track your order page with your order number.'],
]
export const FAQ = () => (
  <Page title="Frequently asked questions">
    {getFaqs().map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>)}
  </Page>
)

const getPolicies = () => ({
  shipping: ['Shipping policy', ['Orders are processed within 1–2 business days.', 'Delivery takes 3–7 business days depending on your location.', `Shipping is free on orders above ₹${FREE_SHIP}; otherwise a flat ₹${SHIP_FEE} fee applies.`]],
  returns: ['Returns & refunds', ['You may return unused items in original packaging within 7 days of delivery.', 'Refunds are issued to the original payment method within 5–7 business days of inspection.', 'Sale and discounted items may be exchange-only.']],
  privacy: ['Privacy policy', ['We collect only what is needed to fulfil your order and improve your experience.', 'We never sell your personal data.', 'Contact us any time to view or delete your data.']],
  terms: ['Terms of service', ['By using Pintersty you agree to these terms.', 'Prices are in INR and include applicable taxes.', 'We may update products, prices and policies without prior notice.']],
})
export function Policy() {
  const { kind } = useParams()
  const p = getPolicies()[kind]
  if (!p) return <NotFound />
  return <Page title={p[0]}>{p[1].map((t) => <p key={t}>{t}</p>)}</Page>
}

export const NotFound = () => (
  <div className="container section center"><h1 className="page-h">Oops — page not found 🙈</h1><Link to="/" className="btn">Back home</Link></div>
)

export const Blog = () => (
  <div className="container section">
    <h1 className="page-h">Blog</h1>
    <div className="posts">{posts.map((p) => <Link key={p.slug} to={`/blog/${p.slug}`} className="post"><div className="post-art"><LazyImage src={BLOG_PHOTOS[p.slug] || showcasePhotos.desk} alt={p.title} className="post-img" /></div><small className="muted">{p.date}</small><h3>{p.title}</h3><span className="link">Read more →</span></Link>)}</div>
  </div>
)

export function BlogPost() {
  const { slug } = useParams()
  const p = posts.find((x) => x.slug === slug)
  if (!p) return <NotFound />
  return <Page title={p.title}><div className="post-art wide"><LazyImage src={BLOG_PHOTOS[p.slug] || showcasePhotos.desk} alt={p.title} className="post-img" eager /></div><small className="muted">{p.date}</small>{p.body.map((t) => <p key={t}>{t}</p>)}<Link to="/blog" className="btn ghost">← Back to blog</Link></Page>
}
