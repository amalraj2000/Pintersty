import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Marquee } from './hooks.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { categories, products, money, FREE_SHIP } from '../data/products.js'

export function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const hits = q.length > 1 ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); onDone?.() } }
  return (
    <form className="search" onSubmit={go}>
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for cute things…" />
      <button aria-label="Search"><Icon n="search" size={20} /></button>
      {hits.length > 0 && (
        <div className="suggest">
          {hits.map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={() => { setQ(''); onDone?.() }}><span>{p.emoji}</span> {p.name} <b>{money(p.price)}</b></Link>)}
          <Link to={`/search?q=${encodeURIComponent(q)}`} className="all" onClick={onDone}>View all results →</Link>
        </div>
      )}
    </form>
  )
}

function SearchOverlay({ onClose }) {
  return <div className="msearch" onClick={onClose}><div className="msearch-in" onClick={(e) => e.stopPropagation()}><button onClick={onClose} aria-label="Close"><Icon n="close" size={22} /></button><SearchBox autoFocus onDone={onClose} /></div></div>
}

function MobileMenu({ open, onClose }) {
  const [view, setView] = useState('root')
  const [exp, setExp] = useState(null)
  useEffect(() => { if (!open) { setView('root'); setExp(null) } }, [open])
  return (
    <>
      <div className={`mnav-overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`mnav ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="mnav-h"><Logo size="sm" /><button className="mx" onClick={onClose} aria-label="Close menu"><Icon n="close" size={18} sw={2.2} /></button></div>
        <div className="mship"><div><b>Free Shipping</b><small>On orders above ₹{FREE_SHIP}</small></div><Link to="/collections/all" onClick={onClose}>Shop All <Icon n="chevR" size={12} sw={2.4} /></Link></div>
        <div className="mnav-body">
          {view === 'root' ? (
            <div key="root" className="mview">
              <button className="mrow" onClick={() => setView('picks')}>Our Picks</button>
              <Link className="mrow" to="/collections/popular" onClick={onClose}>Popular Picks</Link>
              <Link className="mrow" to="/collections/new-arrivals" onClick={onClose}>New &amp; Fresh</Link>
              <Link className="mrow" to="/collections/gift-picks" onClick={onClose}>Gift Picks</Link>
              <Link className="mrow" to="/about" onClick={onClose}>Our Story</Link>
              <Link className="mrow" to="/blog" onClick={onClose}>Blog</Link>
              <Link className="mrow" to="/contact" onClick={onClose}>Contact</Link>
            </div>
          ) : (
            <div key="picks" className="mview">
              <div className="mback"><button onClick={() => setView('root')} aria-label="Back"><Icon n="chevR" size={18} sw={2.2} style={{ transform: 'scaleX(-1)' }} /></button><span>Our Picks</span></div>
              {categories.map((c) => (
                <div key={c.slug} className="mcat">
                  <div className="mcat-row">
                    <Link to={`/collections/${c.slug}`} onClick={onClose}><span className="mthumb" style={{ background: c.color }}>{c.emoji}</span>{c.name}</Link>
                    <button className={exp === c.slug ? 'on' : ''} onClick={() => setExp(exp === c.slug ? null : c.slug)} aria-label="Expand"><Icon n={exp === c.slug ? 'minus' : 'plus'} size={16} sw={2.2} /></button>
                  </div>
                  <div className="msubs" style={{ maxHeight: exp === c.slug ? c.subs.length * 44 + 8 : 0 }}>
                    {c.subs.map((s) => <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`} onClick={onClose}>{s}</Link>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mfollow"><div><span>follow us</span><div className="msocial"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div></div><span className="mmascot" aria-hidden>🧸</span></div>
      </aside>
    </>
  )
}

export default function Header() {
  const { count, wishlist, user, openDrawer } = useStore()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setMenu(false); setSearch(false) }, [pathname])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : '' }, [menu])
  return (
    <>
      <header className={`hdr ${scrolled ? 'scrolled' : ''}`}>
        <div className="hdr-in">
          <button className="burger" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={26} /></button>
          <div className="hdr-logo"><Logo size="md" /></div>
          <nav className="menu">
            <div className="has-mega">
              <NavLink to="/collections/all">Our Picks <Icon n="chevD" size={14} /></NavLink>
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
          <div className="icons">
            <button className="d-only" onClick={() => setSearch(true)} aria-label="Search"><Icon n="search" /></button>
            <Link className="d-only" to={user ? '/account' : '/login'} aria-label="Account"><Icon n="user" /></Link>
            <Link className="d-only" to="/wishlist" aria-label="Wishlist"><Icon n="heart" />{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
            <button onClick={openDrawer} aria-label="Cart" key={count} className={count ? 'bump' : ''}><Icon n="bag" />{count > 0 && <i>{count}</i>}</button>
          </div>
        </div>
      </header>
      <div className="topbar"><Marquee items={['Welcome to Pintersty', `Free Shipping Above ${money(FREE_SHIP).replace('.00', '').replace('Rs. ', '')}`]} /></div>
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </>
  )
}

const Ic = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h4.5v-5h4v5h4.5V10" />,
  search: <><circle cx="10.5" cy="11.5" r="6" /><path d="m15 16 4.5 4.5" /><path d="M18 2.5v4M16 4.5h4" strokeWidth="1.5" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  user: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" /></>,
}
const MIcon = ({ n }) => <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{Ic[n]}</svg>

export function MobileBar() {
  const [search, setSearch] = useState(false)
  const { wishlist, user } = useStore()
  const { pathname } = useLocation()
  const acct = user ? '/account' : '/login'
  const Tab = ({ to, icon, label, badge, on, onClick }) => {
    const inner = <><span className="ico"><MIcon n={icon} />{badge > 0 && <i>{badge}</i>}</span><em>{label}</em></>
    return to ? <Link to={to} className={on ? 'on' : ''}>{inner}</Link> : <button onClick={onClick} className={on ? 'on' : ''}>{inner}</button>
  }
  return (
    <>
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
      <nav className="mbar" aria-label="Quick navigation">
        <Tab to="/" icon="home" label="Home" on={pathname === '/'} />
        <Tab icon="search" label="Search" onClick={() => setSearch(true)} />
        <Tab to="/wishlist" icon="heart" label="Wishlist" badge={wishlist.length} on={pathname === '/wishlist'} />
        <Tab to={acct} icon="user" label="account" on={pathname === '/account' || pathname === '/login'} />
      </nav>
    </>
  )
}
