// SEO: one place that decides every page's title, description, share image and structured data.
// The browser uses it to keep the tab title / meta tags right while people click around; the server uses the very same function to put the
// tags into the FIRST html of a page, which is what Google, WhatsApp, Instagram and Facebook read.
export const SITE = 'Pinterstey'
export const TAGLINE = 'Every gift tells a story'
const clip = (s, n) => { const t = String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t }
export const absUrl = (base, u) => { const s = String(u || ''); if (!s || s.startsWith('data:')) return ''; return /^https?:\/\//.test(s) ? s : s.startsWith('/') ? base + s : '' }
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const SPECIAL = {
  all: ['Shop all gifts, stationery & accessories', 'Browse every cute gift, kawaii stationery piece, plushie and accessory in the Pinterstey store. Free shipping on bigger orders.'],
  'new-arrivals': ['New arrivals: fresh cute gifts & stationery', 'See the newest gifts, stationery, plushies and accessories just added to Pinterstey.'],
  'best-sellers': ['Best sellers: our most loved gifts', 'The gifts and accessories our customers love most. Shop the Pinterstey best sellers.'],
  'gift-picks': ['Gift picks: presents that say “I get you”', 'Hand-picked gifts for every budget and every person. Find the perfect present at Pinterstey.'],
}
const STATIC = {
  '/about': ['About us', `Pinterstey is a small shop for kawaii stationery, desk treasures, plushies and gifts. ${TAGLINE}.`],
  '/contact': ['Contact us', 'Questions about an order or a gift? Get in touch with the Pinterstey team.'],
  '/faq': ['FAQ: orders, shipping & returns', 'Answers to common questions about ordering, delivery, payments and returns at Pinterstey.'],
  '/blog': ['Gift ideas & stories (blog)', 'Gift guides, ideas and stories from the Pinterstey team.'],
  '/policies/shipping': ['Shipping policy', 'How and when Pinterstey ships your order, delivery times and shipping charges.'],
  '/policies/returns': ['Returns and refunds', 'Our returns and refunds policy for Pinterstey orders.'],
  '/policies/privacy': ['Privacy policy', 'How Pinterstey collects, uses and protects your information.'],
  '/policies/terms': ['Terms of service', 'The terms for shopping at Pinterstey.'],
}
const PRIVATE = /^\/(cart|checkout|account|wishlist|login|admin)(\/|$)/

export function metaFor({ path = '/', base = '', product, category, post, settings = {}, rating, products = [] } = {}) {
  const p = path.replace(/\/+$/, '') || '/'
  const url = base + (p === '/' ? '/' : p)
  const out = { title: `${SITE} – ${TAGLINE}`, description: clip(settings.tagline ? `${SITE}: ${settings.tagline}. Cute gifts, kawaii stationery, plushies and accessories with fast delivery across India.` : 'Cute gifts, kawaii stationery, plushies and accessories with fast delivery across India.', 160), image: absUrl(base, '/logo-pink.png'), type: 'website', url, noindex: false, jsonld: [], status: 200 }
  const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + u })) })

  if (PRIVATE.test(p)) return { ...out, title: `${p.split('/')[1][0].toUpperCase() + p.split('/')[1].slice(1)} | ${SITE}`, noindex: true }
  if (p === '/search') return { ...out, title: `Search | ${SITE}`, noindex: true }
  if (p === '/') {
    out.title = `${SITE} – Cute gifts, kawaii stationery & accessories`
    out.jsonld = [
      { '@context': 'https://schema.org', '@type': 'Organization', name: SITE, url: base + '/', logo: absUrl(base, '/logo-pink.png'), sameAs: [settings.instagram, settings.pinterest, settings.youtube, settings.facebook].filter((x) => /^https?:\/\//.test(x || '')) },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: base + '/', potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: base + '/search?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } },
    ]
    return out
  }
  let m
  if ((m = /^\/products\/([^/]+)$/.exec(p))) {
    if (!product) return { ...out, title: `Product not found | ${SITE}`, noindex: true, status: 404 }
    const img = absUrl(base, product.image || product.images?.[0])
    const photos = [...new Set([product.image, ...(product.images || [])].map((u) => absUrl(base, u)).filter(Boolean))].slice(0, 6)
    const tail = ` ${inr(product.price)}${product.mrp > product.price ? ` (was ${inr(product.mrp)})` : ''}. Fast delivery across India.`
    const desc = clip(product.description, 160 - tail.length) || `Buy ${product.name} online at ${SITE}.`
    out.title = `${clip(product.name, 55)} – ${inr(product.price)} | ${SITE}`
    out.description = (desc + tail).slice(0, 165)
    out.image = img || out.image; out.type = 'product'
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: product.name, image: photos.length ? photos : undefined, description: clip(product.description, 500) || product.name, sku: String(product.id), brand: { '@type': 'Brand', name: SITE }, offers: { '@type': 'Offer', url, priceCurrency: 'INR', price: String(Number(product.price)), itemCondition: 'https://schema.org/NewCondition', availability: Number(product.stock) > 0 && !product.soldOut ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: SITE } } }
    if (rating?.n > 0) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: String(Number(rating.avg).toFixed(1)), reviewCount: String(rating.n) }
    out.jsonld = [ld, crumbs([['Home', '/'], ...(category ? [[category.name, '/collections/' + category.slug]] : []), [product.name, p]])]
    out.price = Number(product.price)
    return out
  }
  if ((m = /^\/collections\/([^/]+)$/.exec(p))) {
    const slug = m[1]
    if (SPECIAL[slug]) { [out.title, out.description] = SPECIAL[slug]; out.title += ` | ${SITE}` }
    else if (category) { out.title = `${category.name} – gifts & accessories | ${SITE}`; out.description = clip(category.description, 160) || `Shop ${category.name} at ${SITE}: cute, giftable picks with fast delivery across India.`; if (category.image) out.image = absUrl(base, category.image) || out.image }
    else return { ...out, title: `Collection not found | ${SITE}`, noindex: true, status: 404 }
    const name = SPECIAL[slug] ? SPECIAL[slug][0].split(':')[0] : category.name
    out.jsonld = [crumbs([['Home', '/'], [name, p]])]
    if (products.length) out.jsonld.push({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: products.slice(0, 24).map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/products/${x.handle}`, name: x.name })) })
    return out
  }
  if ((m = /^\/blog\/([^/]+)$/.exec(p))) {
    if (!post) return { ...out, title: `Post not found | ${SITE}`, noindex: true, status: post === undefined ? 200 : 404 }
    out.title = `${clip(post.title, 58)} | ${SITE}`; out.description = clip(post.excerpt || post.body, 160); out.type = 'article'
    if (post.image) out.image = absUrl(base, post.image) || out.image
    out.jsonld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: clip(post.title, 110), description: out.description, image: out.image, datePublished: post.date, author: { '@type': 'Organization', name: SITE }, publisher: { '@type': 'Organization', name: SITE, logo: { '@type': 'ImageObject', url: absUrl(base, '/logo-pink.png') } }, mainEntityOfPage: url }, crumbs([['Home', '/'], ['Blog', '/blog'], [post.title, p]])]
    return out
  }
  if (STATIC[p]) { out.title = `${STATIC[p][0]} | ${SITE}`; out.description = STATIC[p][1]; if (p !== '/about') out.jsonld = [crumbs([['Home', '/'], [STATIC[p][0], p]])]; return out }
  return { ...out, title: `Page not found | ${SITE}`, description: 'This page could not be found.', noindex: true, status: 404 }
}
