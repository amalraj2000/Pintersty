// SEO on the server: the tags that go into a page's first HTML, plus sitemap.xml and robots.txt.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// the site address used in canonical links and the sitemap: SITE_URL if set (recommended: your real domain), otherwise the address the visitor used
export function siteBase(req) {
  const env = (process.env.SITE_URL || '').trim().replace(/\/+$/, '')
  if (/^https?:\/\//.test(env)) return env
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim()
  const proto = String(req.headers['x-forwarded-proto'] || (/^localhost|^127\.|^192\.168\./.test(host) ? 'http' : 'https')).split(',')[0].trim()
  return `${proto}://${host}`
}
export const originBase = (req) => {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim()
  const proto = String(req.headers['x-forwarded-proto'] || (/^localhost|^127\.|^192\.168\./.test(host) ? 'http' : 'https')).split(',')[0].trim()
  return `${proto}://${host}`
}

export function headTags(m) {
  const t = []
  t.push(`<title>${esc(m.title)}</title>`)
  t.push(`<meta name="description" content="${esc(m.description)}" />`)
  t.push(`<meta name="robots" content="${m.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`)
  t.push(`<link rel="canonical" href="${esc(m.url)}" />`)
  t.push(`<meta property="og:site_name" content="Pinterstey" />`)
  t.push(`<meta property="og:locale" content="en_IN" />`)
  t.push(`<meta property="og:type" content="${esc(m.type || 'website')}" />`)
  t.push(`<meta property="og:title" content="${esc(m.title)}" />`)
  t.push(`<meta property="og:description" content="${esc(m.description)}" />`)
  t.push(`<meta property="og:url" content="${esc(m.url)}" />`)
  if (m.image) t.push(`<meta property="og:image" content="${esc(m.image)}" />`)
  t.push(`<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`)
  t.push(`<meta name="twitter:title" content="${esc(m.title)}" />`)
  t.push(`<meta name="twitter:description" content="${esc(m.description)}" />`)
  if (m.image) t.push(`<meta name="twitter:image" content="${esc(m.image)}" />`)
  if (m.type === 'product' && m.price != null) { t.push(`<meta property="product:price:amount" content="${esc(m.price)}" />`, `<meta property="product:price:currency" content="INR" />`) }
  for (const ld of m.jsonld || []) t.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
  return t.join('\n    ')
}

// put the tags into the built index.html (replacing its generic title / description)
export function injectHead(html, m, bodyHtml = '') {
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/<meta\s+name="description"[^>]*>/i, '').replace(/<meta\s+name="robots"[^>]*>/i, '').replace(/<link\s+rel="canonical"[^>]*>/i, '')
  out = out.replace('</head>', `    ${headTags(m)}\n  </head>`)
  if (bodyHtml) out = out.replace('<div id="root">', `<noscript>${bodyHtml}</noscript>\n    <div id="root">`)
  return out
}

export function robotsTxt(base) {
  return `User-agent: *
Allow: /
Allow: /api/media/
Disallow: /admin
Disallow: /api/
Disallow: /cart
Disallow: /checkout
Disallow: /account
Disallow: /wishlist
Disallow: /login
Disallow: /search

Sitemap: ${base}/sitemap.xml
`
}

export function sitemapXml(base, entries) {
  const rows = entries.map((e) => `  <url><loc>${esc(base + e.path)}</loc>${e.lastmod ? `<lastmod>${esc(String(e.lastmod).slice(0, 10))}</lastmod>` : ''}${e.freq ? `<changefreq>${e.freq}</changefreq>` : ''}${e.priority ? `<priority>${e.priority}</priority>` : ''}</url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`
}
export const noscriptBody = (m) => `<h1>${esc(m.title)}</h1><p>${esc(m.description)}</p>`
