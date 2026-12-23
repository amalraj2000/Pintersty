import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import DropSelect from '../components/DropSelect.jsx'
import { Icon } from '../components/Icons.jsx'
import { categories, products, catBySlug, money } from '../data/products.js'
import { NotFound } from './Static.jsx'

const PAGE = 60 // divisible by 2, 3, 4 and 5 columns, so rows stay full
const CATEGORY_ICONS = {
  'drinkware-kitchen': 'cup', 'charms-keychains': 'key', 'soft-toys-plushies': 'heart',
  'cute-stationery': 'edit', 'flowers-pots': 'flower', 'gifts-surprises': 'gift',
  'home-room-decor': 'home2', 'toys-fun': 'star', 'beauty-fashion': 'sparkles', 'tech-accessories': 'headphones',
}
const DESC = {
  popular: 'Loved by everyone, picked just for you. Shop our cutest must-have favourites and best-loved picks!',
  'new-arrivals': 'Fresh off the shelf — the newest cuties just landed.',
  'gift-picks': 'Presents that say “I get you”. Hand-picked gifts for every budget.',
  all: 'Everything cute, in one place.',
}

// a soft, pale teddy that sits in the top-right corner of the collection header (decorative)
function Teddy() {
  return (
    <svg className="coll-teddy" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="30" cy="34" r="15" fill="#f6d2c4" /><circle cx="30" cy="34" r="8" fill="#f9b9c9" />
      <circle cx="90" cy="34" r="15" fill="#f6d2c4" /><circle cx="90" cy="34" r="8" fill="#f9b9c9" />
      <ellipse cx="60" cy="98" rx="30" ry="22" fill="#f6d2c4" /><ellipse cx="60" cy="102" rx="17" ry="13" fill="#fdeee6" />
      <circle cx="33" cy="92" r="9" fill="#f6d2c4" /><circle cx="87" cy="92" r="9" fill="#f6d2c4" />
      <circle cx="60" cy="58" r="34" fill="#f6d2c4" />
      <ellipse cx="60" cy="70" rx="15" ry="12" fill="#fdeee6" />
      <circle cx="48" cy="55" r="3.4" fill="#6b4a4f" /><circle cx="72" cy="55" r="3.4" fill="#6b4a4f" />
      <ellipse cx="60" cy="65" rx="4.6" ry="3.2" fill="#8a5a62" />
      <path d="M60 68.5v3.2m-5.5 1q5.5 4 11 0" fill="none" stroke="#8a5a62" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="66" r="5" fill="#f9b9c9" opacity=".65" /><circle cx="80" cy="66" r="5" fill="#f9b9c9" opacity=".65" />
      <path d="M60 84 L46 78 Q44 86 46 92 Z M60 84 L74 78 Q76 86 74 92 Z" fill="#f48fb1" /><circle cx="60" cy="84" r="4.4" fill="#ee6c9a" />
    </svg>
  )
}

export function resolve(slug) {
  if (slug === 'all') return { title: 'All Products', list: products, desc: DESC.all, defaultSort: 'new' }
  if (slug === 'new-arrivals') return { title: 'New Arrivals', list: products.filter((p) => p.fresh), desc: DESC['new-arrivals'], defaultSort: 'new' }
  if (slug === 'best-sellers') return { title: 'Best Sellers', list: products.filter((p) => p.bestseller), desc: DESC.popular }
  if (slug === 'featured') return { title: 'Featured Products', list: products.filter((p) => p.featured), desc: DESC.popular }
  if (slug === 'popular') return { title: 'Crowd Favourites', list: products.filter((p) => p.popular), desc: DESC.popular }
  if (slug === 'gift-picks') return { title: 'Gift Picks', list: products.filter((p) => p.gift), desc: DESC['gift-picks'] }
  const m = slug.match(/^under-(\d+)$/)
  if (m) return { title: `Under ${m[1]}`, list: products.filter((p) => p.price <= +m[1]), desc: `Cute finds under ${money(+m[1]).replace('.00', '')}.` }
  const c = catBySlug(slug)
  if (c) return { title: c.name, list: products.filter((p) => p.category === slug), desc: c.description || '' }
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

export function Listing({ title, list, desc, empty, defaultSort = 'best' }) {
  const [fopen, setFopen] = useState(false)
  const [sp, setSp] = useSearchParams()
  // sort, filters and page all live in the URL, so back/forward, refresh and shared links keep the exact same view
  const sortP = sp.get('sort')
  const sort = ['low', 'high', 'new', 'best'].includes(sortP) ? sortP : defaultSort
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
  const setSort = (v) => patch({ sort: v === defaultSort ? null : v })
  const setStock = (v) => patch({ stock: (typeof v === 'function' ? v(stock) : v) ? '1' : null })
  const setMax = (v) => patch({ max: typeof v === 'function' ? v(max) : v })
  const setCats = (v) => patch({ cat: (typeof v === 'function' ? v(cats) : v).join(',') })
  const gridRef = useRef(null)
  const moreRef = useRef(null)
  // infinite scroll: show PAGE products, add PAGE more each time the end of the grid comes into view
  const [count, setCount] = useState(PAGE)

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

  const resetKey = `${title}|${sort}|${stock}|${max}|${catKey}|${list.length}`
  useEffect(() => { setCount(PAGE) }, [resetKey])
  const view = shown.slice(0, count)
  const hasMore = count < shown.length
  useEffect(() => {
    const el = moreRef.current
    if (!el || !hasMore) return
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setCount((c) => c + PAGE) }, { rootMargin: '2400px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, count])
  const toggleCat = (s) => setCats((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]))
  const clearAll = () => { setStock(false); setMax(0); setCats([]) }
  const activeCount = (stock ? 1 : 0) + (max ? 1 : 0) + cats.length
  const visibleCategories = categories.filter((c) => (catCounts[c.slug] || 0) > 0 || cats.includes(c.slug))

  return (
    <div className="container section">
      <div className="coll-h"><Teddy /><h1>{title}</h1>{desc && <p>{desc}</p>}</div>

      <div className="ctool2">
        <div className="ctool2-row">
          <div className="ctool2-left">
       
            <span className="fcount tabular-nums">{shown.length} item{shown.length === 1 ? '' : 's'}</span>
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
        <div className="pgrid" ref={gridRef}>{view.map((p) => <ProductCard key={p.id} p={p} instant />)}</div>
      ) : (
        <div className="empty">
          <Icon n="sparkles" size={42} />
          <h3>No matching cute finds</h3>
          <p>{empty || 'Nothing matches those filters right now — try widening your price or clearing filters.'}</p>
          {activeCount > 0 && <button type="button" className="btn small" onClick={clearAll}>Reset filters</button>}
        </div>
      )}

      {view.length > 0 && (
        <div className="inf" aria-live="polite">
          {hasMore
            ? <div className="inf-more" ref={moreRef}><i /><i /><i /><span>Loading more cute finds…</span></div>
            : shown.length > PAGE && <p className="inf-end">You’ve seen all {shown.length} products</p>}
        </div>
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
