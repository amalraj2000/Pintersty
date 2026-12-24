import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { metaFor } from './data/seoShared.js'
import { byHandle, catBySlug, settings, products } from './data/products.js'
import { reviewStats } from './data/reviews.js'

const setMeta = (attr, key, value) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!value) { el?.remove(); return }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', value)
}
// keeps the tab title, description, share tags, canonical link and structured data right for the page being shown
export function applySeo(m) {
  document.title = m.title
  setMeta('name', 'description', m.description)
  setMeta('name', 'robots', m.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large')
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
  link.href = m.url
  setMeta('property', 'og:title', m.title); setMeta('property', 'og:description', m.description); setMeta('property', 'og:url', m.url)
  setMeta('property', 'og:type', m.type || 'website'); setMeta('property', 'og:image', m.image)
  setMeta('name', 'twitter:card', m.image ? 'summary_large_image' : 'summary')
  setMeta('name', 'twitter:title', m.title); setMeta('name', 'twitter:description', m.description); setMeta('name', 'twitter:image', m.image)
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((n) => n.remove())
  for (const ld of m.jsonld || []) { const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s) }
}

// one place that sets the SEO tags for every storefront page as people (and Google's renderer) move around
export function RouteSeo({ version }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (/^\/blog\/[^/]+$/.test(pathname)) return // the blog post page sets its own once the post has loaded
    const base = window.location.origin
    const m = /^\/products\/([^/]+)$/.exec(pathname)
    const c = /^\/collections\/([^/]+)$/.exec(pathname)
    const product = m ? byHandle(decodeURIComponent(m[1])) : undefined
    const category = c ? catBySlug(decodeURIComponent(c[1])) : product ? catBySlug(product.category) : undefined
    const list = c && category ? products.filter((p) => p.category === category.slug).slice(0, 24) : []
    applySeo(metaFor({ path: pathname, base, product, category, settings, rating: product ? reviewStats(product.id) : undefined, products: list }))
  }, [pathname, version])
  return null
}

export function usePageSeo(meta) {
  const key = meta ? meta.title + meta.url : ''
  useEffect(() => { if (meta) applySeo(meta) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
}
