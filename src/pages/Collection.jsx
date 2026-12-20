import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import DropSelect from '../components/DropSelect.jsx'
import { Icon } from '../components/Icons.jsx'
import { categories, products, catBySlug, money } from '../data/products.js'
import { NotFound } from './Static.jsx'

const PAGE = 12
const CATEGORY_ICONS = {
  'drinkware-kitchen': 'cup', 'charms-keychains': 'key', 'soft-toys-plushies': 'heart',
  'cute-stationery': 'edit', 'flowers-pots': 'flower', 'gifts-surprises': 'gift',
  'home-room-decor': 'home2', 'toys-fun': 'star', 'beauty-fashion': 'sparkles', 'tech-accessories': 'headphones',
}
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

const SORTS = [
  ['best', 'Best Selling'],
  ['featured', 'Featured'],
  ['low', 'Price: Low to High'],
  ['high', 'Price: High to Low'],
  ['new', 'Newest First'],
]

const BUDGETS = [0, 99, 249, 499, 999]
const QUICK_BUDGETS = [249, 499, 999]

export function Listing({ title, list, desc, empty }) {
  const [fopen, setFopen] = useState(false)
  const [sp, setSp] = useSearchParams()
  // sort, filters and page all live in the URL, so back/forward, refresh and shared links keep the exact same view
  const sortP = sp.get('sort')
  const sort = ['low', 'high', 'new'].includes(sortP) ? sortP : 'best'
  const stock = sp.get('stock') === '1'
  const max = Math.max(0, Math.min(100000, parseInt(sp.get('max') || '0', 10) || 0))
  const catKey = sp.get('cat') || ''
  const cats = useMemo(() => catKey.split(',').filter(Boolean), [catKey])
  // change filters/sort: always back to page 1 and replace (not push) the history entry
  const patch = (changes) => setSp((prev) => {
    const q = new URLSearchParams(prev)
    Object.entries(changes).forEach(([k, v]) => { if (v === null || v === '' || v === false || v === 0) q.delete(k); else q.set(k, String(v)) })
    q.delete('page')
    return q
  }, { replace: true })
  const setSort = (v) => patch({ sort: v === 'best' ? null : v })
  const setStock = (v) => patch({ stock: (typeof v === 'function' ? v(stock) : v) ? '1' : null })
  const setMax = (v) => patch({ max: typeof v === 'function' ? v(max) : v })
  const setCats = (v) => patch({ cat: (typeof v === 'function' ? v(cats) : v).join(',') })
  const gridRef = useRef(null)
  const rawPage = parseInt(sp.get('page') || '1', 10)
  const setPage = (n, scroll = false) => {
    setSp((prev) => { const q = new URLSearchParams(prev); if (n <= 1) q.delete('page'); else q.set('page', String(n)); return q }, { replace: false })
    if (scroll) requestAnimationFrame(() => gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const inStockCount = useMemo(() => list.filter((p) => !p.soldOut).length, [list])
  const catCounts = useMemo(() => {
    const m = {}
    list.forEach((p) => { m[p.category] = (m[p.category] || 0) + 1 })
    return m
  }, [list])

  const shown = useMemo(() => {
    let l = list.filter((p) => (!stock || !p.soldOut) && (!max || p.price <= max) && (!cats.length || cats.includes(p.category)))
    if (sort === 'low') l = [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') l = [...l].sort((a, b) => b.price - a.price)
    if (sort === 'new') l = [...l].sort((a, b) => b.id - a.id)
    if (sort === 'best') l = [...l].sort((a, b) => b.reviews - a.reviews)
    return l
  }, [list, sort, stock, max, cats])

  useEffect(() => {
    if (!fopen) return
    const onKey = (e) => { if (e.key === 'Escape') setFopen(false) }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [fopen])

  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const page = Math.min(Math.max(Number.isFinite(rawPage) ? rawPage : 1, 1), pages)
  // an out-of-range or junk ?page= in the URL is corrected in place
  useEffect(() => { if (list.length && sp.get('page') && (String(page) !== sp.get('page') || page === 1)) setSp((prev) => { const q = new URLSearchParams(prev); if (page <= 1) q.delete('page'); else q.set('page', String(page)); return q }, { replace: true }) }, [page, pages]) // eslint-disable-line
  const view = shown.slice((page - 1) * PAGE, page * PAGE)
  const from = shown.length ? (page - 1) * PAGE + 1 : 0
  const to = Math.min(page * PAGE, shown.length)
  const pageList = (() => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
    const set = new Set([1, pages, page - 1, page, page + 1])
    if (page <= 3) { set.add(2); set.add(3); set.add(4) }
    if (page >= pages - 2) { set.add(pages - 1); set.add(pages - 2); set.add(pages - 3) }
    const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
    const out = []
    nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('gap' + n); out.push(n) })
    return out
  })()
  const toggleCat = (s) => setCats((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]))
  const clearAll = () => { setStock(false); setMax(0); setCats([]) }
  const activeCount = (stock ? 1 : 0) + (max ? 1 : 0) + cats.length
  const visibleCategories = categories.filter((c) => (catCounts[c.slug] || 0) > 0 || cats.includes(c.slug))

  return (
    <div className="container section">
      <div className="coll-h"><h1>{title}</h1>{desc && <p>{desc}</p>}</div>

      <div className="ctool2">
        <div className="ctool2-row">
          <div className="ctool2-left">
       
            <span className="fcount tabular-nums">{shown.length} item{shown.length === 1 ? '' : 's'}</span>
            <div className="fq-quick" role="group" aria-label="Quick filters">
              <button type="button" className={`fq-btn ${stock ? 'on' : ''}`} aria-pressed={stock} onClick={() => setStock((v) => !v)}>
                In Stock
              </button>
              {QUICK_BUDGETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`fq-btn ${max === b ? 'on' : ''}`}
                  aria-pressed={max === b}
                  onClick={() => setMax((cur) => (cur === b ? 0 : b))}
                >
                  Under ₹{b}
                </button>
              ))}
            </div>
          </div>
     <button type="button" className={`fbtn2 ${activeCount > 0 ? 'active' : ''}`} onClick={() => setFopen(true)}>
              <Icon n="filter" size={18} sw={2} />
              <span>Filters</span>
              {activeCount > 0 && <span className="fbadge tabular-nums">{activeCount}</span>}
            </button>
          {/* <DropSelect
            value={sort}
            onChange={setSort}
            options={SORTS}
            prefix="Sort:"
            icon={<Icon n="sort" size={15} sw={2} />}
            align="right"
            ariaLabel="Sort products"
          /> */}
        </div>

        {activeCount > 0 && (
          <div className="factive-row">
            {stock && (
              <button type="button" className="factive-tag" onClick={() => setStock(false)}>
                In stock only <Icon n="close" size={12} sw={2.5} />
              </button>
            )}
            {max > 0 && (
              <button type="button" className="factive-tag" onClick={() => setMax(0)}>
                Under ₹{max} <Icon n="close" size={12} sw={2.5} />
              </button>
            )}
            {cats.map((slug) => {
              const c = catBySlug(slug)
              return (
                <button key={slug} type="button" className="factive-tag" onClick={() => toggleCat(slug)}>
                  {c?.emoji} {c?.name || slug} <Icon n="close" size={12} sw={2.5} />
                </button>
              )
            })}
            <button type="button" className="factive-clear" onClick={clearAll}>Clear all</button>
          </div>
        )}
      </div>

      {view.length ? (
        <div className="pgrid" ref={gridRef}>{view.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <div className="empty">
          <Icon n="sparkles" size={42} />
          <h3>No matching cute finds</h3>
          <p>{empty || 'Nothing matches those filters right now — try widening your price or clearing filters.'}</p>
          {activeCount > 0 && <button type="button" className="btn small" onClick={clearAll}>Reset filters</button>}
        </div>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="pg-arrow" disabled={page <= 1} onClick={() => setPage(page - 1, true)} aria-label="Previous page"><Icon n="chevL" size={18} sw={2.4} /></button>
          <div className="pg-nums">
            {pageList.map((n) => typeof n === 'string'
              ? <span key={n} className="pg-gap" aria-hidden="true">…</span>
              : <button type="button" key={n} className={page === n ? 'on' : ''} aria-current={page === n ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => page !== n && setPage(n, true)}>{n}</button>)}
          </div>
          <button type="button" className="pg-arrow" disabled={page >= pages} onClick={() => setPage(page + 1, true)} aria-label="Next page"><Icon n="chevR" size={18} sw={2.4} /></button>
          <p className="pg-info">Showing {from}–{to} of {shown.length}</p>
        </nav>
      )}

      {createPortal(<>
      <div className={`overlay ${fopen ? 'show' : ''}`} onClick={() => setFopen(false)} />
      <aside className={`fdrawer fdrawer2 ${fopen ? 'open' : ''}`} aria-hidden={!fopen} aria-label="Product filters">
        <div className="fd2-head">
          <div>
            <h3>Filter Products</h3>
            <small className="tabular-nums">{shown.length} of {list.length} matching</small>
          </div>
          <button type="button" className="fd2-close" onClick={() => setFopen(false)} aria-label="Close filters">
            <Icon n="close" size={18} sw={2.2} />
          </button>
        </div>

        <div className="fd-body fd2-body">
          <div className="fd2-card">
            <button
              type="button"
              role="switch"
              aria-checked={stock}
              className="fd2-switch-row"
              onClick={() => setStock((v) => !v)}
            >
              <div>
                <b>In stock only</b>
                <small className="tabular-nums">{inStockCount} items ready to ship</small>
              </div>
              <span className={`fd2-switch ${stock ? 'on' : ''}`} aria-hidden="true"><i /></span>
            </button>
          </div>

          <div className="fd2-card">
            <div className="fd2-card-h">
              <h4>Price Budget</h4>
              <span className="fd2-val tabular-nums">{max ? `Up to ₹${max}` : 'Any price'}</span>
            </div>
            <input
              type="range"
              className="fd2-range"
              min={49}
              max={1500}
              step={50}
              value={max || 1500}
              aria-label="Maximum price"
              onChange={(e) => {
                const v = Number(e.target.value)
                setMax(v >= 1500 ? 0 : v)
              }}
            />
            <div className="fd2-range-scale">
              <span>₹49</span>
              <span>₹750</span>
              <span>₹1,500+</span>
            </div>
            <div className="fd2-chips">
              {BUDGETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={max === n ? 'on' : ''}
                  onClick={() => setMax(n)}
                >
                  {n ? `Under ₹${n}` : 'Any'}
                </button>
              ))}
            </div>
          </div>

          {visibleCategories.length > 0 && (
            <div className="fd2-card">
              <div className="fd2-card-h">
                <h4>Categories</h4>
                {cats.length > 0 && (
                  <button type="button" className="fd2-reset" onClick={() => setCats([])}>
                    Clear ({cats.length})
                  </button>
                )}
              </div>
              <div className="fd2-cats">
                {visibleCategories.map((c) => {
                  const on = cats.includes(c.slug)
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      className={`fd2-cat ${on ? 'on' : ''}`}
                      aria-pressed={on}
                      onClick={() => toggleCat(c.slug)}
                    >
                  <span className="fd2-cat-e"><Icon n={CATEGORY_ICONS[c.slug] || 'grid'} size={17} /></span>
                      <span className="fd2-cat-n">{c.name}</span>
                      <small className="tabular-nums">{catCounts[c.slug] || 0}</small>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="fd2-foot">
          <button type="button" className="btn ghost" disabled={activeCount === 0} onClick={clearAll}>
            Reset
          </button>
          <button type="button" className="btn" onClick={() => setFopen(false)}>
            Show {shown.length} item{shown.length === 1 ? '' : 's'}
          </button>
        </div>
      </aside>
      </>, document.body)}
    </div>
  )
}

export default function Collection() {
  const { slug } = useParams()
  const r = resolve(slug)
  if (!r) return <NotFound />
  return <Listing key={slug} {...r} />
}
