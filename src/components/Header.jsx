import { useOrderAlertScanner, useOrderAlerts } from '../data/orderAlerts.js'
import { NOTIFICATIONS } from '../featureFlags.js'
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
  const trending = (() => { const ok = products.filter((p) => !p.soldOut); const fresh = ok.filter((p) => p.fresh).sort((a, b) => (b.id || 0) - (a.id || 0)); return (fresh.length ? fresh : ok.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || (b.reviews || 0) - (a.reviews || 0))).slice(0, 5) })() // default list = products tagged "New arrival" (newest first)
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
  const trending = (() => { const ok = products.filter((p) => !p.soldOut); const fresh = ok.filter((p) => p.fresh).sort((a, b) => (b.id || 0) - (a.id || 0)); return (fresh.length ? fresh : ok.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || (b.reviews || 0) - (a.reviews || 0))).slice(0, 5) })() // default list = products tagged "New arrival" (newest first)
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
          {!words.length && <div className="sg-h"><Icon n="sparkles" size={15} sw={2} /> New arrivals</div>}
          {words.length > 0 && catHits.length > 0 && <div className="sg-cats">{catHits.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={finish}><img src={c.image || categoryImg(c.slug)} alt="" />{c.name}</Link>)}</div>}
          {words.length > 0 && hits.length > 0 && <div className="sg-h">Products</div>}
          {list.map((p, i) => (
            <Link key={p.id} to={`/products/${p.handle}`} className={cur === i ? 'cur' : ''} onMouseEnter={() => setCur(i)} onClick={finish}>
              <img loading="lazy" decoding="async" className="sug-thumb" src={p.image || productImg(p)} alt="" />
              <span className="sug-name">{mark(p.name)}</span><b className="pr">{money(p.price)}</b>
            </Link>
          ))}
          {words.length > 0 && !hits.length && !catHits.length && (
            <div className="sg-none">No match for “{q}”. Try another word, or see our new arrivals:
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
                  <p className="msx-none">No matches for “{term}”. Try another word, or see our new arrivals:</p>
                  {trending.slice(0, 3).map((p) => <Link key={p.id} className="msx-hit" to={`/products/${p.handle}`} onClick={onClose}><img loading="lazy" decoding="async" src={p.image || productImg(p)} alt="" /><span>{p.name}</span><b className="pr">{money(p.price)}</b></Link>)}
                </>
              )}
            </>
          ) : (
            <>
              <div className="msx-h">New arrivals</div>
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
  const { user, openAuth } = useStore()
  const [catOpen, setCatOpen] = useState(false)
  useEffect(() => { if (!open) setCatOpen(false) }, [open])
  return (
    <>
      <div className={`mnav-overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`mnav ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="mnav-h"><Logo size="sm" onClick={onClose} /><button className="mx" onClick={onClose} aria-label="Close menu"><Icon n="close" size={18} sw={2.2} /></button></div>
        <div className="mnav-body">
          <div className="mview">
            <Link className="mrow" to="/" onClick={onClose}>Home</Link>
            <Link className="mrow" to="/collections/all" onClick={onClose}>Shop All</Link>
            <button type="button" className={`mrow mrow-cats${catOpen ? ' open' : ''}`} onClick={() => setCatOpen((v) => !v)} aria-expanded={catOpen}>Categories<Icon n="chevD" size={18} sw={2.2} /></button>
            <div className={`mcats${catOpen ? ' open' : ''}`} aria-hidden={!catOpen}>
              <div className="mcats-in">
                {categories.map((c) => (
                  <Link key={c.slug} className="mcat" to={`/collections/${c.slug}`} onClick={onClose} tabIndex={catOpen ? 0 : -1}>
                    <span className="mthumb"><img loading="lazy" decoding="async" src={c.image || categoryImg(c.slug)} alt="" /></span>
                    <span>{c.name}</span>
                  </Link>
                ))}
                <Link className="mcat mcat-all" to="/collections/all" onClick={onClose} tabIndex={catOpen ? 0 : -1}>View all products →</Link>
              </div>
            </div>
            <Link className="mrow" to="/collections/new-arrivals" onClick={onClose}>New Arrivals</Link>
            <Link className="mrow" to="/collections/best-sellers" onClick={onClose}>Best Sellers</Link>
            {user ? <Link className="mrow" to="/account" onClick={onClose}>My Account</Link> : <button className="mrow" onClick={() => { onClose(); openAuth('login') }}>Log in / Sign up</button>}
          </div>
          <div className="mfollow">
            <b>Follow us</b>
            <div>
              <a href={settings.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">{Social.Pinterest}</a>
              <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{Social.Instagram}</a>
              <a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{Social.YouTube}</a>
              <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">{Social.Facebook}</a>
            </div>
          </div>
        </div>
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
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const items = [['/account', 'Overview', 'home'], ['/account?tab=orders', 'My orders', 'package'], ['/account?tab=wishlist', 'Wishlist', 'heart'], ...(NOTIFICATIONS ? [['/account?tab=notifications', 'Notifications', 'bell']] : []), ['/account?tab=profile', 'Profile', 'user']]
  return (
    <div className="hd-acct" ref={ref}>
      <button className={`hd-ic ${open ? 'open' : ''}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">{user?.photo ? <img className="hd-photo" src={user.photo} alt="" /> : <b className="hd-letter">{(user?.name || '?').trim()[0]?.toUpperCase()}</b>}<span>Account</span></button>
      {open && (
        <div className="acct-pop" role="menu">
          <div className="ap-me"><span className="avatar">{user.photo ? <img src={user.photo} alt="" /> : user.name.trim()[0]?.toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div></div>
          {items.map(([to, label, icon]) => <Link key={to} to={to} role="menuitem"><Icon n={icon} size={18} /><span>{label}</span>{label === 'My orders' && orders.length > 0 && <em>{orders.length}</em>}</Link>)}
          <button className="ap-out" role="menuitem" onClick={() => { setOpen(false); logout() }}><Icon n="logout" size={18} /><span>Log out</span></button>
        </div>
      )}
    </div>
  )
}

// category dropdown panel, opened by CSS hover / keyboard focus on its wrapper
// the menu opens on hover/focus; choosing a link closes it right away, and it re-opens the next time the pointer comes back
function AllCats() {
  const [shut, setShut] = useState(false)
  const [tap, setTap] = useState(false) // touch / click opens it too (hover does not exist on tablets)
  const ref = useRef(null)
  useEffect(() => {
    if (!tap) return
    const off = (e) => { if (!ref.current?.contains(e.target)) setTap(false) }
    const esc = (e) => { if (e.key === 'Escape') setTap(false) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [tap])
  return (
    <div ref={ref} className={`hn-drop hn-all${shut ? ' shut' : ''}${tap ? ' tap' : ''}`} onMouseLeave={() => { setShut(false); setTap(false) }}
      onClick={(e) => { if (e.target.closest('a')) { setShut(true); setTap(false); document.activeElement?.blur?.() } }}>
      <button type="button" className="hn-allbtn" aria-haspopup="true" aria-expanded={tap} onClick={() => { setShut(false); setTap((v) => !v) }}>Categories<Icon n="chevD" size={14} sw={2.4} /></button>
      <CatPanel />
    </div>
  )
}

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
        <Link to="/collections/new-arrivals">New Arrivals ✨</Link>
        <Link to="/collections/best-sellers">Best Sellers 💗</Link>
        <Link to="/collections/all" className="cp-all">View All Products →</Link>
      </div>
    </div>
  )
}

// Top strip: a right-to-left scrolling marquee driven by the admin's announcement settings.
function AnnounceBar() {
  if (settings.announcementOn === false) return null
  // what the admin typed in Settings > Announcement text is shown as written (split on • or |);
  // only when it is empty do the live shipping / COD defaults appear
  const slides = (() => {
    const custom = settings.announcementOn && settings.promoText
      ? String(settings.promoText).split(/[•|]/).map((t) => t.trim()).filter(Boolean)
      : []
    if (custom.length) return custom
    const list = [`Free shipping on orders over ₹${Number(FREE_SHIP).toLocaleString('en-IN')}`]
    if (settings.codEnabled) list.push('Cash on delivery available')
    return list
  })()
  const run = (
    <>{slides.map((t, n) => <span className="tb-item" key={n}><Icon n="gift" size={14} /><b>{t}</b></span>)}</>
  )
  return (
    <div className="topbar" role="marquee" aria-label={slides.join('. ')}>
      <div className="tb-track" style={{ '--tb-dur': `${Math.max(14, slides.join('').length * 0.22)}s` }} aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((n) => <div className="tb-run" key={n}>{run}</div>)}
      </div>
    </div>
  )
}

export default function Header() {
  const { count, wishlist, user, orders, openDrawer, openAuth, logout } = useStore()
  useOrderAlertScanner(NOTIFICATIONS ? user?.email : null, orders)
  const alerts = useOrderAlerts(NOTIFICATIONS ? user?.email : null)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [dsClosing, setDsClosing] = useState(false)
  const closeDs = () => { setDsClosing(true); setTimeout(() => { setDsearch(false); setDsClosing(false) }, 160) }
  const [dsearch, setDsearch] = useState(false) // desktop: search starts as an icon next to Account and expands on click
  const { pathname, search: qs } = useLocation()
  const onAccount = /^\/account/.test(pathname) && !!user
  const acctTab = new URLSearchParams(qs).get('tab') || 'overview'
  const deskTab = acctTab === 'overview' ? 'orders' : acctTab
  useEffect(() => { setMenu(false); setSearch(false); setDsearch(false) }, [pathname])
  // lock the page behind the side menu. `overflow:hidden` alone does not stop touch scrolling on iOS/Android browsers, so pin the body in place and restore the scroll position on close
  useEffect(() => {
    if (!menu) return
    const y = window.scrollY
    const b = document.body.style
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow }
    b.position = 'fixed'; b.top = `-${y}px`; b.width = '100%'; b.overflow = 'hidden'
    return () => {
      b.position = prev.position; b.top = prev.top; b.width = prev.width; b.overflow = prev.overflow
      window.scrollTo(0, y)
    }
  }, [menu])
  const wish = user
    ? <Link className="hd-ic" to="/wishlist" aria-label="Wishlist"><Icon n="heart" size={26} /><span>Wishlist</span>{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
    : <button type="button" className="hd-ic" onClick={() => openAuth('login')} aria-label="Wishlist"><Icon n="heart" size={26} /><span>Wishlist</span></button>
  return (
    <>
      <AnnounceBar />
      <header className="hdr">
        <div className="container hdr-main">
          <button className="hd-burger m-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="sort" size={26} sw={2} /></button>
          <div className="hdr-logo"><Logo size="md" cap /></div>
          {onAccount ? (
            <nav className="hdr-search d-only hdr-acct" aria-label="Account">
              {[['orders', 'My orders', 'package'], ['wishlist', 'Wishlist', 'heart'], ...(NOTIFICATIONS ? [['notifications', 'Notifications', 'bell']] : []), ['profile', 'Profile', 'user']].map(([k, label, ic]) => (
                <Link key={k} to={`/account?tab=${k}`} className={deskTab === k ? 'active' : ''} aria-current={deskTab === k ? 'page' : undefined}>
                  <Icon n={ic} size={18} />{label}
                  {k === 'orders' && orders.length > 0 && <em className="hn-count">{orders.length}</em>}
                  {k === 'wishlist' && wishlist.length > 0 && <em className="hn-count">{wishlist.length}</em>}
                  {k === 'notifications' && alerts.unread > 0 && <em className="hn-count">{alerts.unread}</em>}
                </Link>
              ))}
              <button type="button" className="acct-out" onClick={logout} aria-label="Log out" title="Log out"><Icon n="logout" size={20} /></button>
            </nav>
          ) : null}
          <div className="hdr-icons">
            <button className={`hd-ic m-only${onAccount ? ' no-m' : ''}`} onClick={() => setSearch(true)} aria-label="Search"><Icon n="search" size={26} /></button>
            {/* on the account page these two are already in the tab row, so they are not repeated */}
            {!onAccount && (<>
            {dsearch && <div className={`ds-wrap d-only${dsClosing ? ' closing' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape') closeDs() }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeDs() }}><SearchBox autoFocus onDone={closeDs} /></div>}
            {!dsearch && <span className="d-only"><button type="button" className="hd-ic ds-btn" onClick={() => setDsearch(true)} aria-label="Search"><Icon n="search" size={26} /><span>Search</span></button></span>}
            <span className="d-only">{user ? <AccountMenu /> : <button type="button" className="hd-ic" onClick={() => openAuth('login')} aria-label="Log in or sign up"><Icon n="user" size={26} /><span>Account</span></button>}</span>
            <span className={`d-only${user ? ' in-hide' : ''}`}>{wish}</span>
            </>)}
            <button className={`hd-ic ${count ? 'bump' : ''}${onAccount ? ' no-d no-m' : ''}${user ? ' in-hide' : ''}`} key={count} onClick={openDrawer} aria-label="Cart"><Icon n="bag" size={26} /><span>Cart</span>{count > 0 && <i>{count}</i>}</button>
          </div>
        </div>
        {!onAccount && (
        <nav className="hdr-nav d-only" aria-label="Main">
          <div className="container hn-in">
            <div className="hn-links">
              <NavLink to="/" end><Icon n="home" size={18} />Home</NavLink>
              <NavLink to="/collections/all" end>Shop All</NavLink>
              <AllCats />
              <NavLink to="/collections/new-arrivals">New Arrivals</NavLink>
              <NavLink to="/collections/best-sellers">Best Sellers</NavLink>
            </div>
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
  const T = ({ to, icon, label, badge, on, onClick, photo, letter }) => {
    const inner = <><span className="ico">{photo ? <img className="hd-photo" src={photo} alt="" /> : letter ? <b className="hd-letter">{letter}</b> : <Icon n={icon} size={24} />}{badge > 0 && <i>{badge}</i>}</span><em>{label}</em></>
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
        <T to="/account?tab=profile" icon="user" photo={user.photo} letter={(user.name || '?').trim()[0]?.toUpperCase()} label="Profile" on={acctTab === 'profile'} />
        <T icon="logout" label="Log out" onClick={logout} />
      </nav>
    )}
    <nav className={`mbar${onAccount ? ' on-acct' : ''}`} aria-label="Quick navigation">
      <T to="/" icon="home" label="Home" on={pathname === '/'} />
      <T to="/collections/all" icon="grid" label="Shop" on={pathname.startsWith('/collections')} />
      {user ? <T to="/wishlist" icon="heart" label="Wishlist" badge={wishlist.length} on={pathname === '/wishlist'} /> : <T icon="heart" label="Wishlist" onClick={() => openAuth('login')} />}
      {user ? <T to="/account" icon="user" photo={user.photo} letter={(user.name || '?').trim()[0]?.toUpperCase()} label="Account" on={pathname.startsWith('/account')} /> : <T icon="user" label="Account" onClick={() => openAuth('login')} />}
    </nav>
    </>
  )
}
