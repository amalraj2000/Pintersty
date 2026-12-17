import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Marquee } from './hooks.jsx'
import { useStore } from '../context/Store.jsx'
import { categories, products, money, FREE_SHIP } from '../data/products.js'

export function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const nav = useNavigate()
  const hits = q.length > 1 ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); setFocus(false); onDone?.() } }
  return (
    <form className="search" onSubmit={go}>
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)} placeholder="Search for cute things…" />
      <button aria-label="Search">🔍</button>
      {focus && hits.length > 0 && (
        <div className="suggest">
          {hits.map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={() => { setQ(''); onDone?.() }}><span>{p.emoji}</span> {p.name} <b>{money(p.price)}</b></Link>)}
          <Link to={`/search?q=${encodeURIComponent(q)}`} className="all" onClick={onDone}>View all results →</Link>
        </div>
      )}
    </form>
  )
}

export default function Header() {
  const { count, wishlist, user, openDrawer } = useStore()
  const [menu, setMenu] = useState(false)
  const [open, setOpen] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setMenu(false) }, [pathname])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : '' }, [menu])

  return (
    <>
      <div className="topbar"><Marquee items={['Welcome to Pintersty', `Free Shipping Above ${money(FREE_SHIP).replace('.00', '')}`, 'Free gifts on every big haul 🎁', 'Little things, big joy']} /></div>
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        <div className="header-main container">
          <button className="burger" onClick={() => setMenu(true)} aria-label="Open menu"><span /><span /><span /></button>
          <Logo size={scrolled ? 'sm' : 'md'} />
          <nav className="menu">
            <div className="has-mega">
              <NavLink to="/collections/all">Our Picks <small>▾</small></NavLink>
              <div className="mega">
                {categories.map((c) => (
                  <div key={c.slug} className="mega-col">
                    <Link to={`/collections/${c.slug}`} className="mega-h"><span style={{ background: c.color }}>{c.emoji}</span>{c.name}</Link>
                    {c.subs.map((s) => <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`}>{s}</Link>)}
                  </div>
                ))}
              </div>
            </div>
            <NavLink to="/collections/popular">Popular Picks</NavLink>
            <NavLink to="/collections/new-arrivals">New &amp; Fresh</NavLink>
            <NavLink to="/collections/gift-picks">Gift Picks</NavLink>
          </nav>
          <div className="header-search"><SearchBox /></div>
          <div className="icons">
            <Link to={user ? '/account' : '/login'} title="Account" aria-label="Account">👤</Link>
            <Link to="/wishlist" title="Wishlist" className="hide-xs" aria-label="Wishlist">♡{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
            <button onClick={openDrawer} title="Cart" aria-label="Cart" key={count} className={count ? 'bump' : ''}>🛍️{count > 0 && <i>{count}</i>}</button>
          </div>
        </div>
      </header>

      <div className={`mnav-overlay ${menu ? 'show' : ''}`} onClick={() => setMenu(false)} />
      <aside className={`mnav ${menu ? 'open' : ''}`}>
        <div className="mnav-h"><Logo size="sm" tone="white" tag={false} /><button onClick={() => setMenu(false)} aria-label="Close">✕</button></div>
        <div className="mnav-body">
          {categories.map((c) => (
            <div key={c.slug} className="acc">
              <button onClick={() => setOpen(open === c.slug ? null : c.slug)} className={open === c.slug ? 'on' : ''}><span>{c.emoji} {c.name}</span><b>{open === c.slug ? '−' : '+'}</b></button>
              <div className="acc-b" style={{ maxHeight: open === c.slug ? 40 + c.subs.length * 38 : 0 }}>
                <Link to={`/collections/${c.slug}`}>Shop all {c.name}</Link>
                {c.subs.map((s) => <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`}>{s}</Link>)}
              </div>
            </div>
          ))}
          <Link to="/collections/popular" className="mlink">Popular Picks</Link>
          <Link to="/collections/new-arrivals" className="mlink">New &amp; Fresh</Link>
          <Link to="/collections/gift-picks" className="mlink">Gift Picks</Link>
          <Link to="/about" className="mlink">Our Story</Link>
          <Link to="/blog" className="mlink">Blog</Link>
          <Link to="/contact" className="mlink">Contact</Link>
        </div>
      </aside>
    </>
  )
}

export function MobileBar() {
  const [search, setSearch] = useState(false)
  const { wishlist, user } = useStore()
  const { pathname } = useLocation()
  const Item = ({ to, icon, label, badge }) => <NavLink to={to} end className={() => (pathname === to ? 'on' : '')}><span>{icon}{badge > 0 && <i>{badge}</i>}</span>{label}</NavLink>
  return (
    <>
      {search && <div className="msearch"><button onClick={() => setSearch(false)} aria-label="Close">✕</button><SearchBox autoFocus onDone={() => setSearch(false)} /></div>}
      <nav className="mbar">
        <Item to="/" icon="🏠" label="Home" />
        <button onClick={() => setSearch(true)}><span>🔍</span>Search</button>
        <Item to="/wishlist" icon="♡" label="Wishlist" badge={wishlist.length} />
        <Item to={user ? '/account' : '/login'} icon="👤" label="Account" />
      </nav>
    </>
  )
}
