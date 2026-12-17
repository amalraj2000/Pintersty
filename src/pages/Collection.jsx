import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import { categories, products, catBySlug, money } from '../data/products.js'
import { NotFound } from './Static.jsx'

export function resolve(slug) {
  if (slug === 'all') return { title: 'All Products', list: products }
  if (slug === 'new-arrivals') return { title: 'New & Fresh', list: products.filter((p) => p.isNew) }
  if (slug === 'popular') return { title: 'Popular Picks', list: products.filter((p) => p.popular) }
  if (slug === 'gift-picks') return { title: 'Gift Picks', list: products.filter((p) => p.gift) }
  const m = slug.match(/^under-(\d+)$/)
  if (m) return { title: `Under ${money(+m[1])}`, list: products.filter((p) => p.price <= +m[1]) }
  const c = catBySlug(slug)
  if (c) return { title: c.name, list: products.filter((p) => p.category === slug) }
  return null
}

export function Listing({ title, list, showCats }) {
  const [sort, setSort] = useState('featured')
  const [stock, setStock] = useState(false)
  const [max, setMax] = useState(0)
  const shown = useMemo(() => {
    let l = list.filter((p) => (!stock || !p.soldOut) && (!max || p.price <= max))
    if (sort === 'low') l = [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') l = [...l].sort((a, b) => b.price - a.price)
    if (sort === 'new') l = [...l].sort((a, b) => b.id - a.id)
    return l
  }, [list, sort, stock, max])
  return (
    <div className="container section">
      <h1 className="page-h">{title}</h1>
      <div className="toolbar">
        {showCats && <div className="chips"><Link to="/collections/all">All</Link>{categories.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`}>{c.name}</Link>)}</div>}
        <label><input type="checkbox" checked={stock} onChange={(e) => setStock(e.target.checked)} /> In stock only</label>
        <select value={max} onChange={(e) => setMax(+e.target.value)}><option value={0}>Any price</option>{[99, 249, 499, 999].map((n) => <option key={n} value={n}>Under {money(n)}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="new">Newest</option></select>
        <span className="muted">{shown.length} products</span>
      </div>
      {shown.length ? <div className="grid">{shown.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="muted center">Nothing here yet — try other filters.</p>}
    </div>
  )
}

export default function Collection() {
  const { slug } = useParams()
  const r = resolve(slug)
  if (!r) return <NotFound />
  return <Listing key={slug} {...r} showCats />
}
