import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { categories, products, money, FREE_SHIP, settings } from '../data/products.js'
import { categoryImg, productImg } from '../data/images.js'

export function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const hits = q.length > 1 ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); onDone?.() } }
  return (
    <form className="search" onSubmit={go}>
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cute diecuts, lamps, plushies..." />
      <button aria-label="Search"><Icon n="search" size={20} /></button>
      {hits.length > 0 && (
        <div className="suggest">
          {hits.map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={() => { setQ(''); onDone?.() }}><img loading="lazy" decoding="async" className="sug-thumb" src={p.image || productImg(p)} alt="" /> <span className="sug-name">{p.name}</span> <b>{money(p.price)}</b></Link>)}
          <Link to={`/search?q=${encodeURIComponent(q)}`} className="all" onClick={onDone}>View all results →</Link>
        </div>
      )}
    </form>
  )
}

function SearchOverlay({ onClose }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', esc) }
  }, [onClose])
  const term = q.trim()
  const hits = term.length > 1 ? products.filter((p) => p.name.toLowerCase().includes(term.toLowerCase())).slice(0, 6) : []
  const go = (e) => { e.preventDefault(); if (term) { nav(`/search?q=${encodeURIComponent(term)}`); onClose() } }
  return (
    <div className="msearch" onClick={onClose}>
      <div className="msx" role="dialog" aria-label="Search" onClick={(e) => e.stopPropagation()}>
        <div className="msx-top"><b>Search</b><button type="button" onClick={onClose} aria-label="Close search"><Icon n="close" size={18} sw={2.2} /></button></div>
        <form className="msx-form" onSubmit={go}>
          <Icon n="search" size={20} sw={2} />
          <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search diecuts, lamps, plushies..." enterKeyHint="search" aria-label="Search products" />
          {q && <button type="button" className="msx-clear" onClick={() => { setQ(''); ref.current?.focus() }} aria-label="Clear"><Icon n="close" size={14} sw={2.4} /></button>}
          <button className="msx-go" aria-label="Search"><Icon n="chevR" size={18} sw={2.4} /></button>
        </form>
        <div className="msx-body">
          {term.length > 1 ? (
            hits.length ? (
              <>
                <div className="msx-h">Products</div>
                {hits.map((p) => <Link key={p.id} className="msx-hit" to={`/products/${p.handle}`} onClick={onClose}><img loading="lazy" decoding="async" src={p.image || productImg(p)} alt="" /><span>{p.name}</span><b>{money(p.price)}</b></Link>)}
                <Link className="msx-all" to={`/search?q=${encodeURIComponent(term)}`} onClick={onClose}>See all results for “{term}” <Icon n="chevR" size={14} sw={2.4} /></Link>
              </>
            ) : <p className="msx-none">No matches for “{term}”. Try another word.</p>
          ) : (
            <>
              <div className="msx-h">Popular categories</div>
              <div className="msx-chips">
                {categories.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={onClose}><img loading="lazy" decoding="async" src={categoryImg(c.slug)} alt="" />{c.name}</Link>)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MobileMenu({ open, onClose }) {
  const { user, openAuth, logout } = useStore()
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
              <button className="mrow" onClick={() => setView('picks')}>Shop by Category</button>
              <Link className="mrow" to="/collections/popular" onClick={onClose}>Crowd Favourites</Link>
              <Link className="mrow" to="/collections/new-arrivals" onClick={onClose}>Fresh Drops</Link>
              <Link className="mrow" to="/collections/gift-picks" onClick={onClose}>Gift Picks</Link>
              {user ? <Link className="mrow" to="/account" onClick={onClose}>My Account</Link> : <button className="mrow" onClick={() => { onClose(); openAuth('login') }}>Log in / Sign up</button>}
              {user && <Link className="mrow" to="/track-order" onClick={onClose}>Track Order</Link>}
              <Link className="mrow" to="/about" onClick={onClose}>Our Story</Link>
              <Link className="mrow" to="/blog" onClick={onClose}>Blog</Link>
              <Link className="mrow" to="/contact" onClick={onClose}>Contact</Link>
              {user && <button className="mrow" onClick={() => { onClose(); logout() }}>Log out</button>}
            </div>
          ) : (
            <div key="picks" className="mview">
              <div className="mback"><button onClick={() => setView('root')} aria-label="Back"><Icon n="chevR" size={18} sw={2.2} style={{ transform: 'scaleX(-1)' }} /></button><span>Shop by Category</span></div>
              {categories.map((c) => (
                <div key={c.slug} className="mcat">
                  <div className="mcat-row">
                    <Link to={`/collections/${c.slug}`} onClick={onClose}><span className="mthumb" style={{ background: c.color }}><img loading="lazy" decoding="async" src={categoryImg(c.slug)} alt="" /></span>{c.name}</Link>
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
        <div className="mfollow"><div><span>follow us</span><div className="msocial"><a href={settings.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">{Social.Pinterest}</a><a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{Social.Instagram}</a><a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{Social.YouTube}</a><a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">{Social.Facebook}</a></div></div><span className="mmascot" aria-hidden><Icon n="gift" size={42} /></span></div>
      </aside>
    </>
  )
}

const LBL = { home: 'Home', shop: 'Shop', search: 'Search', cats: 'Categories', heart: 'Wishlist', bag: 'Cart', user: 'Log in' }

function AccountMenu() {
  const { user, logout, orders } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname, search } = useLocation()
  useEffect(() => { setOpen(false) }, [pathname, search])
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const items = [['/account', 'Overview', 'home'], ['/account?tab=orders', 'My orders', 'package'], ['/account?tab=wishlist', 'Wishlist', 'heart'], ['/account?tab=profile', 'Profile', 'user']]
  return (
    <div className="acct-menu d-only" ref={ref}>
      <button className={`ic-l ${open ? 'open' : ''}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"><Icon n="user" size={24} /><em>Account</em></button>
      {open && (
        <div className="acct-pop" role="menu">
          <div className="ap-me"><span className="avatar">{user.name.trim()[0]?.toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div></div>
          {items.map(([to, label, icon]) => <Link key={to} to={to} role="menuitem"><Icon n={icon} size={18} /><span>{label}</span>{label === 'My orders' && orders.length > 0 && <em>{orders.length}</em>}</Link>)}
          <button className="ap-out" role="menuitem" onClick={() => { setOpen(false); logout() }}><Icon n="logout" size={18} /><span>Log out</span></button>
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { count, wishlist, user, openDrawer, openAuth } = useStore()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  useEffect(() => { setMenu(false); setSearch(false) }, [pathname])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 30); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : '' }, [menu])
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); setQ('') } }
  const navRef = useRef(null)
  // iOS-style segmented control: one glass pill slides to the hovered / active item
  const placeInd = (el) => {
    const nav = navRef.current
    if (!nav) return
    const target = el || nav.querySelector('a.active')
    if (!target) { nav.style.setProperty('--io', '0'); return }
    const ind = nav.querySelector('.menu-ind')
    if (ind && nav.style.getPropertyValue('--ix') !== target.offsetLeft + 'px') { ind.classList.remove('flow'); void ind.offsetWidth; ind.classList.add('flow') }
    nav.style.setProperty('--ix', target.offsetLeft + 'px')
    nav.style.setProperty('--iw', target.offsetWidth + 'px')
    nav.style.setProperty('--io', '1')
  }
  const onNavOver = (e) => { const a = e.target.closest?.('.menu2 > a, .menu2 .has-mega > a'); if (a) placeInd(a) }
  useEffect(() => { const t = setTimeout(() => placeInd(), 30); return () => clearTimeout(t) }, [pathname, user])
  useEffect(() => { const f = () => placeInd(); window.addEventListener('resize', f); document.fonts?.ready?.then(f); return () => window.removeEventListener('resize', f) }, [])
  const MegaCats = ({ cls }) => (
    <div className={cls}>
      <div className="mega2-grid">
        {categories.map((c) => (
          <Link key={c.slug} to={`/collections/${c.slug}`} className="mega2-item">
            <span className="mega2-ic" style={{ background: c.color }}><img loading="lazy" decoding="async" src={categoryImg(c.slug)} alt="" /></span>
            <div className="mega2-t">
              <b>{c.name}</b>
              <small>{c.subs.slice(0, 3).join(' · ')}</small>
            </div>
            <Icon n="chevR" size={14} sw={2} className="mega2-arr" />
          </Link>
        ))}
      </div>
      <div className="mega2-foot">
        <Link to="/collections/new-arrivals">Fresh Drops ✨</Link>
        <Link to="/collections/popular">Crowd Favourites 💗</Link>
        <Link to="/collections/all" className="mega2-all">View All Products →</Link>
      </div>
    </div>
  )
  return (
    <>
      <div className="topbar2">
        <div className="tb-in">
          <span className="tb-promo"><b>{settings.announcementOn ? settings.promoText : `Welcome to ${settings.storeName}`}</b></span>
          <span className="tb-links">{user && <><Link to="/track-order">Track Order</Link><i>|</i></>}{user ? <Link to="/account">My Account</Link> : <button type="button" className="tb-btn" onClick={() => openAuth('login')}>Log in</button>}<i>|</i><Link to="/faq">Help</Link></span>
        </div>
      </div>
      <header className={`hdr ${scrolled ? 'scrolled' : ''}`}>
        <div className="hdr-in">
          <div className="hdr-logo"><Logo size="md" /></div>
          <form className="hsearch" onSubmit={go}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cute diecuts, lamps, plushies..." aria-label="Search" />
            <button aria-label="Search"><Icon n="search" size={20} sw={2} /></button>
          </form>
          <div className="icons">
            {user ? (
              <>
                <AccountMenu />
                <Link className="ic-l" to="/wishlist" aria-label="Wishlist"><Icon n="heart" size={24} /><em>Wishlist</em>{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
                <button className={`ic-l ${count ? 'bump' : ''}`} key={count} onClick={openDrawer} aria-label="Cart"><Icon n="bag" size={24} /><em>Cart</em>{count > 0 && <i>{count}</i>}</button>
              </>
            ) : (
              <button type="button" className="ic-l d-only" onClick={() => openAuth('login')} aria-label="Log in or sign up"><Icon n="user" size={24} /><em>Log in</em></button>
            )}
            <button className="burger m-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={24} sw={2} /></button>
          </div>
        </div>
        <div className="nav2 d-only">
          <div className="nav2-in">
            <nav className="menu2" ref={navRef} onMouseOver={onNavOver} onMouseLeave={() => placeInd()} onFocus={onNavOver} onBlur={() => placeInd()}>
              <span className="menu-ind" aria-hidden="true" />
              <NavLink to="/" end><Icon n="home" size={17} />Home</NavLink>
              <NavLink to="/collections/all"><Icon n="grid" size={17} />Shop</NavLink>
              <div className="has-mega"><NavLink to="/collections/all"><Icon n="tag" size={17} />Categories <Icon n="chevD" size={13} sw={2.4} /></NavLink><MegaCats cls="mega mega2" /></div>
              <NavLink to="/collections/gift-picks"><Icon n="heart" size={17} />Gift Picks</NavLink>
              {user && <NavLink to="/track-order"><Icon n="truck" size={17} />Track Order</NavLink>}
              <NavLink to="/contact"><Icon n="mail" size={17} />Contact</NavLink>
            </nav>
          </div>
        </div>
      </header>
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </>
  )
}

const Ic = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h4.5v-5h4v5h4.5V10" />,
  shop: <><path d="M5 8h14l-1 11.2a1.5 1.5 0 0 1-1.5 1.3h-9A1.5 1.5 0 0 1 6 19.2L5 8Z" /><path d="M9 8V7a3 3 0 0 1 6 0v1M9.5 12.5c.6 1 1.4 1.5 2.5 1.5s1.9-.5 2.5-1.5" /></>,
  cats: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  bag: <><path d="M4.5 9h15l-1.3 10.2a1.5 1.5 0 0 1-1.5 1.3H7.3a1.5 1.5 0 0 1-1.5-1.3L4.5 9Z" /><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" /></>,
  user: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" /></>,
}
const MIcon = ({ n }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{Ic[n]}</svg>

export function MobileBar() {
  const { wishlist, count, openDrawer, user, openAuth } = useStore()
  const { pathname, search } = useLocation()
  const [searching, setSearching] = useState(false)
  useEffect(() => { setSearching(false) }, [pathname, search])
  const Tab = ({ to, icon, badge, on, onClick }) => {
    const inner = <><span className="ico"><MIcon n={icon} />{badge > 0 && <i>{badge}</i>}</span><em>{LBL[icon]}</em></>
    return to ? <Link to={to} className={on ? 'on' : ''}>{inner}</Link> : <button onClick={onClick} className={on ? 'on' : ''}>{inner}</button>
  }
  return (
    <>
    <nav className="mbar" aria-label="Quick navigation" style={{ gridTemplateColumns: 'repeat(' + (user ? 5 : 4) + ', 1fr)' }}>
      <Tab to="/" icon="home" on={pathname === '/'} />
      <Tab icon="search" on={searching || pathname === '/search'} onClick={() => setSearching(true)} />
      <Tab to="/collections/cute-stationery" icon="cats" on={pathname.startsWith('/collections/') && pathname !== '/collections/all'} />
      {user ? (
        <>
          <Tab to="/wishlist" icon="heart" badge={wishlist.length} on={pathname === '/wishlist'} />
          <Tab icon="bag" badge={count} onClick={openDrawer} />
        </>
      ) : <Tab icon="user" onClick={() => openAuth('login')} />}
    </nav>
    {searching && <SearchOverlay onClose={() => setSearching(false)} />}
    </>
  )
}
