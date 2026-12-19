import { Link, useParams } from 'react-router-dom'
import { posts } from '../data/products.js'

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
  return <StaticPage title="Contact us"><p>We’d love to hear from you. For help with an order or a product, email <a href="mailto:hello@pintersty.com">hello@pintersty.com</a>.</p></StaticPage>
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
