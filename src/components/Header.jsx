import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { categories, products, money, FREE_SHIP, settings } from '../data/products.js'
import { categoryImg, productImg } from '../data/images.js'

const hay = (p) => `${p.name} ${p.category || p.cat || ''} ${p.sub || ''} ${(p.tags || []).join(' ')}`.toLowerCase()
function suggest(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hits = words.length ? products.filter((p) => words.every((w) => hay(p).includes(w))).slice(0, 6) : []
  const catHits = words.length ? categories.filter((c) => words.every((w) => `${c.name} ${(c.subs || []).join(' ')}`.toLowerCase().includes(w))).slice(0, 3) : []
  const trending = [...products].filter((p) => !p.soldOut).sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || (b.reviews || 0) - (a.reviews || 0)).slice(0, 5)
  return { words, hits, catHits, trending }
}
export function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [cur, setCur] = useState(-1)
  const nav = useNavigate()
  const term = q.trim().toLowerCase()
  const words = term.split(/\s+/).filter(Boolean)
  // suggestions come straight from the live catalog (products + categories tables)
  const hits = words.length ? products.filter((p) => words.every((w) => hay(p).includes(w))).slice(0, 6) : []
  const catHits = words.length ? categories.filter((c) => words.every((w) => `${c.name} ${(c.subs || []).join(' ')}`.toLowerCase().includes(w))).slice(0, 3) : []
  const trending = [...products].filter((p) => !p.soldOut).sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || (b.reviews || 0) - (a.reviews || 0)).slice(0, 5)
  const list = words.length ? hits : trending
  const close = () => { setOpen(false); setCur(-1) }
  const finish = () => { setQ(''); close(); onDone?.() }
  const go = (e) => { e.preventDefault(); if (cur >= 0 && list[cur]) { nav(`/products/${list[cur].handle}`); return finish() } if (q.trim()) { nav(`/search?q=${encodeURIComponent(q.trim())}`); close(); onDone?.() } }
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setCur((c) => (c + 1) % Math.max(list.length, 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCur((c) => (c <= 0 ? list.length - 1 : c - 1)) }
    else if (e.key === 'Escape') close()
  }
  const mark = (name) => {
    if (!words.length) return name
    const i = name.toLowerCase().indexOf(words[0])
    return i < 0 ? name : <>{name.slice(0, i)}<mark>{name.slice(i, i + words[0].length)}</mark>{name.slice(i + words[0].length)}</>
  }
  return (
    <form className={`search ${open ? 'is-open' : ''}`} onSubmit={go} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close() }}>
      <input autoFocus={autoFocus} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setCur(-1) }} onFocus={() => setOpen(true)} onKeyDown={key} placeholder="Search cute diecuts, lamps, plushies..." autoComplete="off" aria-label="Search products" />
      {q && <button type="button" className="search-clear" aria-label="Clear" onClick={() => { setQ(''); setCur(-1) }}><Icon n="close" size={14} sw={2.4} /></button>}
      <button aria-label="Search"><Icon n="search" size={20} /></button>
      {open && (
        <div className="suggest" onMouseDown={(e) => e.preventDefault()}>
          {!words.length && <div className="sg-h"><Icon n="flame" size={15} sw={2} /> Trending now</div>}
          {words.length > 0 && catHits.length > 0 && <div className="sg-cats">{catHits.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={finish}><img src={c.image || categoryImg(c.slug)} alt="" />{c.name}</Link>)}</div>}
          {words.length > 0 && hits.length > 0 && <div className="sg-h">Products</div>}
          {list.map((p, i) => (
            <Link key={p.id} to={`/products/${p.handle}`} className={cur === i ? 'cur' : ''} onMouseEnter={() => setCur(i)} onClick={finish}>
              <img loading="lazy" decoding="async" className="sug-thumb" src={p.image || productImg(p)} alt="" />
              <span className="sug-name">{mark(p.name)}</span><b className="pr">{money(p.price)}</b>
            </Link>
          ))}
          {words.length > 0 && !hits.length && !catHits.length && (
            <div className="sg-none">No match for “{q}”. Try another word, or see what's trending:
              {trending.slice(0, 3).map((p) => <Link key={p.id} to={`/products/${p.handle}`} onClick={finish}>{p.name}</Link>)}
            </div>
          )}
          {!words.length && <div className="sg-chips">{categories.slice(0, 6).map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={finish}>{c.name}</Link>)}</div>}
          {words.length > 0 && hits.length > 0 && <Link to={`/search?q=${encodeURIComponent(q.trim())}`} className="all" onClick={finish}>View all results for “{q.trim()}” →</Link>}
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
  const { words, hits, catHits, trending } = suggest(q)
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
          {words.length ? (
            <>
              {catHits.length > 0 && <div className="msx-chips">{catHits.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={onClose}><img loading="lazy" decoding="async" src={c.image || categoryImg(c.slug)} alt="" />{c.name}</Link>)}</div>}
              {hits.length > 0 ? (
                <>
                  <div className="msx-h">Products</div>
                  {hits.map((p) => <Link key={p.id} className="msx-hit" to={`/products/${p.handle}`} onClick={onClose}><img loading="lazy" decoding="async" src={p.image || productImg(p)} alt="" /><span>{p.name}</span><b className="pr">{money(p.price)}</b></Link>)}
                  <Link className="msx-all" to={`/search?q=${encodeURIComponent(term)}`} onClick={onClose}>See all results for “{term}” <Icon n="chevR" size={14} sw={2.4} /></Link>
                </>
              ) : !catHits.length && (
                <>
                  <p className="msx-none">No matches for “{term}”. Try another word, or see what's trending:</p>
                  {trending.slice(0, 3).map((p) => <Link key={p.id} className="msx-hit" to={`/products/${p.handle}`} onClick={onClose}><img loading="lazy" decoding="async" src={p.image || productImg(p)} alt="" /><span>{p.name}</span><b className="pr">{money(p.price)}</b></Link>)}
                </>
              )}
            </>
          ) : (
            <>
              <div className="msx-h">Trending now</div>
              {trending.map((p) => <Link key={p.id} className="msx-hit" to={`/products/${p.handle}`} onClick={onClose}><img loading="lazy" decoding="async" src={p.image || productImg(p)} alt="" /><span>{p.name}</span><b className="pr">{money(p.price)}</b></Link>)}
              <div className="msx-h">Popular categories</div>
              <div className="msx-chips">
                {categories.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={onClose}><img loading="lazy" decoding="async" src={c.image || categoryImg(c.slug)} alt="" />{c.name}</Link>)}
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
    <div className="hd-acct" ref={ref}>
      <button className={`hd-ic ${open ? 'open' : ''}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"><Icon n="user" size={26} /><span>Account</span></button>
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

// category dropdown panel, opened by CSS hover / keyboard focus on its wrapper
function CatPanel() {
  return (
    <div className="cat-panel">
      <div className="cp-grid">
        {categories.map((c) => (
          <Link key={c.slug} to={`/collections/${c.slug}`} className="cp-item">
            <span className="cp-ic"><img loading="lazy" decoding="async" src={c.image || categoryImg(c.slug)} alt="" /></span>
            <span className="cp-t"><b>{c.name}</b><small>{c.subs.slice(0, 3).join(' · ')}</small></span>
          </Link>
        ))}
      </div>
      <div className="cp-foot">
        <Link to="/collections/new-arrivals">Fresh Drops ✨</Link>
        <Link to="/collections/popular">Crowd Favourites 💗</Link>
        <Link to="/collections/all" className="cp-all">View All Products →</Link>
      </div>
    </div>
  )
}

export default function Header() {
  const { count, wishlist, user, orders, openDrawer, openAuth, logout } = useStore()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const { pathname, search: qs } = useLocation()
  const onAccount = /^\/account/.test(pathname) && !!user
  const acctTab = new URLSearchParams(qs).get('tab') || 'overview'
  useEffect(() => { setMenu(false); setSearch(false) }, [pathname])
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : '' }, [menu])
  const wish = user
    ? <Link className="hd-ic" to="/wishlist" aria-label="Wishlist"><Icon n="heart" size={26} /><span>Wishlist</span>{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
    : <button type="button" className="hd-ic" onClick={() => openAuth('login')} aria-label="Wishlist"><Icon n="heart" size={26} /><span>Wishlist</span></button>
  return (
    <>
      {true && (
        <div className="topbar">
          <div className="container tb-in">
            <span className="tb-promo"><Icon n="gift" size={18} /><b>{(settings.announcementOn && settings.promoText) || `Free Shipping on orders above ₹${FREE_SHIP}!`}</b></span>
            <span className="tb-links">
              <Icon n="headphones" size={17} />
              {user && <><Link to="/track-order">Track Order</Link><i>|</i></>}
              {user ? <Link to="/account">My Account</Link> : <button type="button" onClick={() => openAuth('login')}>My Account</button>}
              <i>|</i><Link to="/faq">Help</Link>
            </span>
          </div>
        </div>
      )}
      <header className="hdr">
        <div className="container hdr-main">
          <button className="hd-burger m-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={26} sw={2} /></button>
          <div className="hdr-logo"><Logo size="md" /></div>
          {onAccount ? (
            <nav className="hdr-search d-only hdr-acct" aria-label="Account">
              {[['overview', 'Overview', 'home'], ['orders', 'My orders', 'package'], ['wishlist', 'Wishlist', 'heart'], ['profile', 'Profile', 'user']].map(([k, label, ic]) => (
                <Link key={k} to={k === 'overview' ? '/account' : `/account?tab=${k}`} className={acctTab === k ? 'active' : ''} aria-current={acctTab === k ? 'page' : undefined}>
                  <Icon n={ic} size={18} />{label}
                  {k === 'orders' && orders.length > 0 && <em className="hn-count">{orders.length}</em>}
                  {k === 'wishlist' && wishlist.length > 0 && <em className="hn-count">{wishlist.length}</em>}
                </Link>
              ))}
              <button type="button" className="acct-out" onClick={logout} aria-label="Log out" title="Log out"><Icon n="logout" size={20} /></button>
            </nav>
          ) : <div className="hdr-search d-only"><SearchBox /></div>}
          <div className="hdr-icons">
            <button className={`hd-ic m-only${onAccount ? ' no-m' : ''}`} onClick={() => setSearch(true)} aria-label="Search"><Icon n="search" size={26} /></button>
            {/* on the account page these two are already in the tab row, so they are not repeated */}
            {!onAccount && (<>
            <span className="d-only">{user ? <AccountMenu /> : <button type="button" className="hd-ic" onClick={() => openAuth('login')} aria-label="Log in or sign up"><Icon n="user" size={26} /><span>Account</span></button>}</span>
            <span className="d-only">{wish}</span>
            </>)}
            <button className={`hd-ic ${count ? 'bump' : ''}${onAccount ? ' no-d no-m' : ''}`} key={count} onClick={openDrawer} aria-label="Cart"><Icon n="bag" size={26} /><span>Cart</span>{count > 0 && <i>{count}</i>}</button>
          </div>
        </div>
        {!onAccount && (
        <nav className="hdr-nav d-only" aria-label="Main">
          <div className="container hn-in">
            <div className="hn-drop hn-all">
              <button type="button" className="hn-allbtn"><Icon n="sort" size={19} sw={2} />All Categories<Icon n="chevD" size={14} sw={2.4} /></button>
              <CatPanel />
            </div>
            <div className="hn-links">
              <NavLink to="/" end><Icon n="home" size={18} />Home</NavLink>
              <NavLink to="/collections/all" end><Icon n="grid" size={18} />Shop</NavLink>
              <NavLink to="/collections/gift-picks"><Icon n="heart" size={18} />Gift Picks</NavLink>
            </div>
            <Link className="hn-deals" to="/collections/popular"><Icon n="sparkles" size={18} />Special Deals</Link>
          </div>
        </nav>
        )}
      </header>
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </>
  )
}

export function MobileBar() {
  const { wishlist, count, openDrawer, user, openAuth, orders, logout } = useStore()
  const { pathname, search: qs } = useLocation()
  const onAccount = /^\/account/.test(pathname) && !!user
  const acctTab = new URLSearchParams(qs).get('tab') || 'overview'
  const T = ({ to, icon, label, badge, on, onClick }) => {
    const inner = <><span className="ico"><Icon n={icon} size={24} />{badge > 0 && <i>{badge}</i>}</span><em>{label}</em></>
    return to ? <Link to={to} className={on ? 'on' : ''}>{inner}</Link> : <button type="button" onClick={onClick} className={on ? 'on' : ''}>{inner}</button>
  }
  return (
    <>
    {onAccount && (
      // phones only (CSS): on the account page the bottom bar becomes the account menu
      <nav className="mbar mbar-acct" aria-label="Account">
        <T to="/account" icon="home" label="Overview" on={acctTab === 'overview'} />
        <T to="/account?tab=orders" icon="package" label="My orders" badge={orders.length} on={acctTab === 'orders'} />
        <T to="/account?tab=wishlist" icon="heart" label="Wishlist" badge={wishlist.length} on={acctTab === 'wishlist'} />
        <T to="/account?tab=profile" icon="user" label="Profile" on={acctTab === 'profile'} />
        <T icon="logout" label="Log out" onClick={logout} />
      </nav>
    )}
    <nav className={`mbar${onAccount ? ' on-acct' : ''}`} aria-label="Quick navigation">
      <T to="/" icon="home" label="Home" on={pathname === '/'} />
      <T to="/collections/all" icon="grid" label="Shop" on={pathname.startsWith('/collections')} />
      {user ? <T to="/wishlist" icon="heart" label="Wishlist" badge={wishlist.length} on={pathname === '/wishlist'} /> : <T icon="heart" label="Wishlist" onClick={() => openAuth('login')} />}
      <T icon="bag" label="Cart" badge={count} onClick={openDrawer} />
      {user ? <T to="/account" icon="user" label="Account" on={pathname.startsWith('/account')} /> : <T icon="user" label="Account" onClick={() => openAuth('login')} />}
    </nav>
    </>
  )
}
