import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { categories, products, catBySlug, money } from '../data/products.js'
import { NotFound } from './Static.jsx'

const PAGE = 12
const DESC = {
  popular: 'Loved by everyone, picked just for you 💗 Shop our cutest must-have favourites and best-loved picks! ✨',
  'new-arrivals': 'Fresh off the shelf — the newest cuties just landed. ✨',
  'gift-picks': 'Presents that say “I get you”. Hand-picked gifts for every budget 🎁',
  all: 'Everything cute, in one place.',
}

export function resolve(slug) {
  if (slug === 'all') return { title: 'All Products', list: products, desc: DESC.all }
  if (slug === 'new-arrivals') return { title: 'Fresh Drops', list: products.filter((p) => p.isNew), desc: DESC['new-arrivals'] }
  if (slug === 'popular') return { title: 'Crowd Favourites', list: products.filter((p) => p.popular), desc: DESC.popular }
  if (slug === 'gift-picks') return { title: 'Gift Picks', list: products.filter((p) => p.gift), desc: DESC['gift-picks'] }
  const m = slug.match(/^under-(\d+)$/)
  if (m) return { title: `Under ${m[1]}`, list: products.filter((p) => p.price <= +m[1]), desc: `Cute finds under ${money(+m[1]).replace('.00', '')}.` }
  const c = catBySlug(slug)
  if (c) return { title: c.name, list: products.filter((p) => p.category === slug), desc: `Shop ${c.name} — ${c.subs.slice(0, 4).join(', ')} and more.` }
  return null
}

const SORTS = [['best', 'Best Selling'], ['featured', 'Featured'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['new', 'Newest first']]

export function Listing({ title, list, desc, empty }) {
  const [sort, setSort] = useState('best')
  const [stock, setStock] = useState(false)
  const [max, setMax] = useState(0)
  const [cats, setCats] = useState([])
  const [fopen, setFopen] = useState(false)
  const [page, setPage] = useState(1)
  const shown = useMemo(() => {
    let l = list.filter((p) => (!stock || !p.soldOut) && (!max || p.price <= max) && (!cats.length || cats.includes(p.category)))
    if (sort === 'low') l = [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') l = [...l].sort((a, b) => b.price - a.price)
    if (sort === 'new') l = [...l].sort((a, b) => b.id - a.id)
    if (sort === 'best') l = [...l].sort((a, b) => b.reviews - a.reviews)
    return l
  }, [list, sort, stock, max, cats])
  useEffect(() => setPage(1), [sort, stock, max, cats])
  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const view = shown.slice((page - 1) * PAGE, page * PAGE)
  const toggleCat = (s) => setCats((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]))
  return (
    <div className="container section">
      <div className="coll-h"><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
      <div className="ctool">
        <button className="fbtn" onClick={() => setFopen(true)}><Icon n="filter" size={26} /> Filter{(stock || max || cats.length) ? <i /> : null}</button>
        <label className="sortby"><Icon n="sort" size={18} /><span>Sort By<span className="sb-cur">: {SORTS.find((s) => s[0] === sort)[1]}</span></span><Icon n="chevD" size={16} />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      {view.length ? <div className="pgrid">{view.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="muted center" style={{ padding: '40px 0' }}>{empty || 'Nothing here yet — try other filters.'}</p>}
      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => <button key={i} className={page === i + 1 ? 'on' : ''} onClick={() => { setPage(i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{i + 1}</button>)}
          {page < pages && <button onClick={() => { setPage(page + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-label="Next"><Icon n="chevR" size={16} /></button>}
        </nav>
      )}
      <div className={`overlay ${fopen ? 'show' : ''}`} onClick={() => setFopen(false)} />
      <aside className={`fdrawer ${fopen ? 'open' : ''}`}>
        <div className="drawer-h"><h3>Filter</h3><button onClick={() => setFopen(false)} aria-label="Close"><Icon n="close" size={20} /></button></div>
        <div className="fd-body">
          <h4>Availability</h4><label className="chk"><input type="checkbox" checked={stock} onChange={(e) => setStock(e.target.checked)} /> In stock only</label>
          <h4>Price</h4><div className="fchips">{[0, 99, 249, 499, 999].map((n) => <button key={n} className={max === n ? 'on' : ''} onClick={() => setMax(n)}>{n ? `Under ${n}` : 'Any'}</button>)}</div>
          <h4>Category</h4>{categories.map((c) => <label key={c.slug} className="chk"><input type="checkbox" checked={cats.includes(c.slug)} onChange={() => toggleCat(c.slug)} /> {c.name}</label>)}
        </div>
        <div className="drawer-f"><button className="btn block" onClick={() => setFopen(false)}>Show {shown.length} products</button><button className="link" onClick={() => { setStock(false); setMax(0); setCats([]) }}>Clear all</button></div>
      </aside>
    </div>
  )
}

export default function Collection() {
  const { slug } = useParams()
  const r = resolve(slug)
  if (!r) return <NotFound />
  return <Listing key={slug} {...r} />
}
