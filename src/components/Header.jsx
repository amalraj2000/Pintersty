import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { categories, products, money, FREE_SHIP, settings } from '../data/products.js'
<<<<<<< HEAD
=======
import { categoryImg, productImg } from '../data/images.js'
>>>>>>> development

export function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const hits = q.length > 1 ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); onDone?.() } }
  return (
    <form className="search" onSubmit={go}>
<<<<<<< HEAD
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for cute things…" />
      <button aria-label="Search"><Icon n="search" size={20} /></button>
      {hits.length > 0 && (
        <div className="suggest">
          {hits.map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={() => { setQ(''); onDone?.() }}><span>{p.emoji}</span> {p.name} <b>{money(p.price)}</b></Link>)}
=======
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cute diecuts, lamps, plushies..." />
      <button aria-label="Search"><Icon n="search" size={20} /></button>
      {hits.length > 0 && (
        <div className="suggest">
          {hits.map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={() => { setQ(''); onDone?.() }}><img className="sug-thumb" src={p.image || productImg(p)} alt="" /> <span className="sug-name">{p.name}</span> <b>{money(p.price)}</b></Link>)}
>>>>>>> development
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
  const { user } = useStore()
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
              <Link className="mrow" to={user ? '/account' : '/login'} onClick={onClose}>My Account</Link>
              <Link className="mrow" to="/track-order" onClick={onClose}>Track Order</Link>
              <Link className="mrow" to="/about" onClick={onClose}>Our Story</Link>
              <Link className="mrow" to="/blog" onClick={onClose}>Blog</Link>
              <Link className="mrow" to="/contact" onClick={onClose}>Contact</Link>
            </div>
          ) : (
            <div key="picks" className="mview">
              <div className="mback"><button onClick={() => setView('root')} aria-label="Back"><Icon n="chevR" size={18} sw={2.2} style={{ transform: 'scaleX(-1)' }} /></button><span>Shop by Category</span></div>
              {categories.map((c) => (
                <div key={c.slug} className="mcat">
                  <div className="mcat-row">
<<<<<<< HEAD
                    <Link to={`/collections/${c.slug}`} onClick={onClose}><span className="mthumb" style={{ background: c.color }}>{c.emoji}</span>{c.name}</Link>
=======
                    <Link to={`/collections/${c.slug}`} onClick={onClose}><span className="mthumb" style={{ background: c.color }}><img src={categoryImg(c.slug)} alt="" /></span>{c.name}</Link>
>>>>>>> development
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
<<<<<<< HEAD
        <div className="mfollow"><div><span>follow us</span><div className="msocial"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div></div><span className="mmascot" aria-hidden>🧸</span></div>
=======
        <div className="mfollow"><div><span>follow us</span><div className="msocial"><a href={settings.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">{Social.Pinterest}</a><a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{Social.Instagram}</a><a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{Social.YouTube}</a><a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">{Social.Facebook}</a></div></div><span className="mmascot" aria-hidden>🧸</span></div>
>>>>>>> development
      </aside>
    </>
  )
}

<<<<<<< HEAD
const Gift = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="9" width="17" height="11" rx="2" /><path d="M3 9h18v-3H3zM12 6v14M12 6c-1-3-5-3.5-5-1.5S11 6 12 6Zm0 0c1-3 5-3.5 5-1.5S13 6 12 6Z" /></svg>
=======
>>>>>>> development
const LBL = { home: 'Home', shop: 'Shop', cats: 'Categories', heart: 'Wishlist', bag: 'Cart', user: 'Account' }

export default function Header() {
  const { count, wishlist, user, openDrawer } = useStore()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  useEffect(() => { setMenu(false); setSearch(false) }, [pathname])
<<<<<<< HEAD
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
=======
  useEffect(() => { const f = () => setScrolled(window.scrollY > 30); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
>>>>>>> development
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : '' }, [menu])
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q)}`); setQ('') } }
  const acct = user ? '/account' : '/login'
  const MegaCats = ({ cls }) => (
    <div className={cls}>
<<<<<<< HEAD
      {categories.map((c) => (
        <div key={c.slug} className="mega-col">
          <Link to={`/collections/${c.slug}`} className="mega-h"><span style={{ background: c.color }}>{c.emoji}</span>{c.name}</Link>
          {c.subs.map((s) => <Link key={s} to={`/search?q=${encodeURIComponent(s.split(' ')[0])}`}>{s}</Link>)}
        </div>
      ))}
=======
      <div className="mega2-grid">
        {categories.map((c) => (
          <Link key={c.slug} to={`/collections/${c.slug}`} className="mega2-item">
            <span className="mega2-ic" style={{ background: c.color }}><img src={categoryImg(c.slug)} alt="" /></span>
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
>>>>>>> development
    </div>
  )
  return (
    <>
      <div className="topbar2">
        <div className="tb-in">
          <span className="tb-promo"><b>{settings.announcementOn ? settings.promoText : `Welcome to ${settings.storeName}`}</b></span>
          <span className="tb-links"><Link to="/track-order">Track Order</Link><i>|</i><Link to={acct}>My Account</Link><i>|</i><Link to="/faq">Help</Link></span>
        </div>
      </div>
      <header className={`hdr ${scrolled ? 'scrolled' : ''}`}>
        <div className="hdr-in">
          <div className="hdr-logo"><Logo size="md" /></div>
          <form className="hsearch" onSubmit={go}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cute diecuts, lamps, plushies..." aria-label="Search" />
<<<<<<< HEAD
            <button aria-label="Search"><Icon n="search" size={22} sw={2} /></button>
          </form>
          <div className="icons">
            <Link className="d-only ic-l" to={acct} aria-label="Account"><Icon n="user" size={26} /><em>Account</em></Link>
            <Link className="ic-l" to="/wishlist" aria-label="Wishlist"><Icon n="heart" size={26} /><em>Wishlist</em><i>{wishlist.length}</i></Link>
            <button className={`ic-l ${count ? 'bump' : ''}`} key={count} onClick={openDrawer} aria-label="Cart"><Icon n="bag" size={26} /><em>Cart</em><i>{count}</i></button>
            <button className="burger m-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={26} sw={2} /></button>
=======
            <button aria-label="Search"><Icon n="search" size={20} sw={2} /></button>
          </form>
          <div className="icons">
            <Link className="d-only ic-l" to={acct} aria-label="Account"><Icon n="user" size={24} /><em>Account</em></Link>
            <Link className="ic-l" to="/wishlist" aria-label="Wishlist"><Icon n="heart" size={24} /><em>Wishlist</em>{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
            <button className={`ic-l ${count ? 'bump' : ''}`} key={count} onClick={openDrawer} aria-label="Cart"><Icon n="bag" size={24} /><em>Cart</em>{count > 0 && <i>{count}</i>}</button>
            <button className="burger m-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={24} sw={2} /></button>
>>>>>>> development
          </div>
        </div>
        <div className="nav2 d-only">
          <div className="nav2-in">
<<<<<<< HEAD
            <div className="has-mega allcat">
              <button className="allcat-b"><Icon n="sort" size={20} sw={2} /> All Categories <Icon n="chevD" size={14} sw={2.4} /></button>
              <MegaCats cls="mega" />
            </div>
            <nav className="menu2">
              <NavLink to="/" end><Icon n="home" size={18} />Home</NavLink>
              <NavLink to="/collections/all"><Icon n="grid" size={18} />Shop</NavLink>
              <div className="has-mega"><NavLink to="/collections/all"><Icon n="tag" size={18} />Categories <Icon n="chevD" size={13} sw={2.4} /></NavLink><MegaCats cls="mega" /></div>
              <NavLink to="/collections/gift-picks"><Icon n="heart" size={18} />Offers</NavLink>
              <NavLink to="/contact"><Icon n="mail" size={18} />Contact</NavLink>
            </nav>
            <Link to="/collections/popular" className="deals">✨ Special Deals</Link>
=======
            <nav className="menu2">
              <NavLink to="/" end><Icon n="home" size={17} />Home</NavLink>
              <NavLink to="/collections/all"><Icon n="grid" size={17} />Shop</NavLink>
              <div className="has-mega"><NavLink to="/collections/all"><Icon n="tag" size={17} />Categories <Icon n="chevD" size={13} sw={2.4} /></NavLink><MegaCats cls="mega mega2" /></div>
              <NavLink to="/collections/gift-picks"><Icon n="heart" size={17} />Gift Picks</NavLink>
              <NavLink to="/track-order"><Icon n="truck" size={17} />Track Order</NavLink>
              <NavLink to="/contact"><Icon n="mail" size={17} />Contact</NavLink>
            </nav>
>>>>>>> development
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
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  bag: <><path d="M4.5 9h15l-1.3 10.2a1.5 1.5 0 0 1-1.5 1.3H7.3a1.5 1.5 0 0 1-1.5-1.3L4.5 9Z" /><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" /></>,
  user: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" /></>,
}
<<<<<<< HEAD
const MIcon = ({ n }) => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{Ic[n]}</svg>

export function MobileBar() {
  const { wishlist, user, count, openDrawer } = useStore()
  const { pathname } = useLocation()
  const acct = user ? '/account' : '/login'
=======
const MIcon = ({ n }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{Ic[n]}</svg>

export function MobileBar() {
  const { wishlist, count, openDrawer } = useStore()
  const { pathname } = useLocation()
>>>>>>> development
  const Tab = ({ to, icon, badge, on, onClick }) => {
    const inner = <><span className="ico"><MIcon n={icon} />{badge > 0 && <i>{badge}</i>}</span><em>{LBL[icon]}</em></>
    return to ? <Link to={to} className={on ? 'on' : ''}>{inner}</Link> : <button onClick={onClick} className={on ? 'on' : ''}>{inner}</button>
  }
  return (
    <nav className="mbar" aria-label="Quick navigation">
      <Tab to="/" icon="home" on={pathname === '/'} />
      <Tab to="/collections/all" icon="shop" on={pathname === '/collections/all'} />
      <Tab to="/collections/cute-stationery" icon="cats" on={pathname.startsWith('/collections/') && pathname !== '/collections/all'} />
      <Tab to="/wishlist" icon="heart" badge={wishlist.length} on={pathname === '/wishlist'} />
      <Tab icon="bag" badge={count} onClick={openDrawer} />
    </nav>
  )
}
