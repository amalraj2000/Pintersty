import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AdminProvider, useAdmin } from './adminStore.jsx'
const Login = lazy(() => import('./pages/Login.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Orders = lazy(() => import('./pages/Orders.jsx'))
const Categories = lazy(() => import('./pages/Categories.jsx'))
const Products = lazy(() => import('./pages/Products.jsx'))
const Reviews = lazy(() => import('./pages/Reviews.jsx'))
const Customers = lazy(() => import('./pages/Customers.jsx'))
const Transactions = lazy(() => import('./pages/Transactions.jsx'))
const Coupons = lazy(() => import('./pages/Coupons.jsx'))
const FreeGifts = lazy(() => import('./pages/FreeGifts.jsx'))
const Seasons = lazy(() => import('./pages/Seasons.jsx'))
const Subscribers = lazy(() => import('./pages/Subscribers.jsx'))
const Blog = lazy(() => import('./pages/Blog.jsx'))
const Admins = lazy(() => import('./pages/Admins.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Notifications = lazy(() => import('./pages/Notifications.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
import { NOTIFICATIONS } from '../featureFlags.js'
import { Ico, Svg } from './ui.jsx'
import { useOrderNotices, useStatusWatcher, timeAgo } from './orderNotices.js'
import { PageLoader } from '../components/Skeleton.jsx'
import { withSeasonal } from '../data/season.js'
import { defaultSettings } from '../data/seed.js'
import './admin.css'

const NAV = [
  { group: 'Workspace', links: [['/admin', 'dashboard', 'Overview', null, true], ['/admin/orders', 'orders', 'Orders', 'orders'], ['/admin/transactions', 'transactions', 'Transactions', 'orders'], ['/admin/customers', 'customers', 'Customers', 'orders']] },
  { group: 'Catalog', links: [['/admin/products', 'products', 'Products', 'products'], ['/admin/categories', 'categories', 'Categories', 'categories'], ['/admin/reviews', 'reviews', 'Reviews', 'reviews'], ['/admin/blog', 'blog', 'Blog', 'blog'], /* FREE GIFT OFF: ['/admin/free-gifts', 'products', 'Free gifts', 'products'], */ ['/admin/coupons', 'coupons', 'Coupons', 'coupons'], ['/admin/subscribers', 'subscribers', 'Sweet drops', 'subscribers']] },
  { group: 'Manage', links: [['/admin/admins', 'admins', 'Team access', 'super'], ['/admin/seasons', 'settings', 'Seasons', 'settings'], ['/admin/settings', 'settings', 'Site settings', 'settings'], ['/admin/profile', 'profile', 'My profile']] },
]

const SETTINGS_SUB = [['store', 'Store'], ['banners', 'Banners'], ['shipping', 'Shipping & storefront'], ['social', 'Social links']]

// Sections shown as "Coming soon" to super admins (developers keep full access)
const SOON = ['/admin/transactions', '/admin/coupons', '/admin/blog', '/admin/reviews', '/admin/subscribers', '/admin/customers']
const isSoon = (me, to) => me?.role === 'super' && SOON.includes(to)

function Guard({ perm, children, soon }) {
  const { can, me } = useAdmin()
  if (soon && isSoon(me, soon)) return <div className="card nope"><span className="lk"><Ico n="lock" size={34} /></span><h2>Coming soon</h2><p>This section isn't available yet.</p></div>
  if (perm === 'super' ? !['super', 'developer'].includes(me.role) : perm && !can(perm)) return <div className="card nope"><span className="lk"><Ico n="lock" size={34} /></span><h2>No access</h2><p>You don't have permission to view this page.</p></div>
  return children
}

function Shell() {
  const { me, can, settings, logout, toasts, dismiss, status, reload } = useAdmin()
  const [open, setOpen] = useState(false)
  const [subOpen, setSubOpen] = useState(null) // null = open automatically while on a settings page
  const nav = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => { if (!pathname.startsWith('/admin/settings')) setSubOpen(null) }, [pathname]) // going to any other menu folds the Site settings list away
  if (status === 'loading') return <PageLoader full />
  if (status === 'error') return <div className="adm-load"><div style={{ fontSize: 40 }} aria-hidden="true">🌸</div><b style={{ color: 'var(--adm-text, #4a1230)', fontSize: 18 }}>We'll be right back</b><span style={{ maxWidth: 340, textAlign: 'center' }}>Something is taking a little longer than usual. Please check your internet connection and try again in a moment.</span><button className="abtn" onClick={reload}>Try again</button></div>
  if (!me) return <Login />
  const brandName = settings?.storeName || 'Pinterstey'
  const settingsTab = pathname.split('/')[3] || 'store'
  const setOpenSub = subOpen ?? pathname.startsWith('/admin/settings')
  const bannerCount = withSeasonal(Array.isArray(settings?.banners) && settings.banners.length ? settings.banners : defaultSettings.banners).length
  const groups = NAV.map((g) => ({ ...g, links: g.links.filter(([, , , p]) => !p || (p === 'super' ? ['super', 'developer'].includes(me.role) : can(p))) })).filter((g) => g.links.length)
  const currentPage = NAV.flatMap((group) => group.links).find(([to, , , , end]) => end ? pathname === to : pathname.startsWith(to))
  return (
    <div className="adm">
      <aside className={`side ${open ? 'open' : ''}`}>
        <Link to="/admin" className="side-logo" aria-label={`${brandName} — go to Overview`} onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="" className="adm-brand-img" />
          <div className="adm-brand-meta">
            <strong>{brandName}</strong>
            <small>Admin studio</small>
          </div>
        </Link>
        <nav>{groups.map((group) => <section className="nav-group" key={group.group}><small>{group.group}</small>{group.links.map(([to, ic, label, , end]) => to === '/admin/settings' ? (
          <div className={`nav-sub-wrap${setOpenSub ? ' open' : ''}`} key={to}>
            <button type="button" className={`nav-parent${pathname.startsWith(to) ? ' active' : ''}`} aria-expanded={setOpenSub} onClick={(e) => { const wrap = e.currentTarget.parentElement; if (!pathname.startsWith(to)) nav('/admin/settings/store'); setSubOpen(!setOpenSub); if (!setOpenSub) setTimeout(() => wrap?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60) /* the sub-menu opens below: scroll the sidebar so all of it is visible */ }}><i><Ico n={ic} size={19} /></i>{label}<b className="chev" aria-hidden="true" /></button>
            {setOpenSub && <div className="nav-sub">{SETTINGS_SUB.map(([id, l]) => <Link key={id} to={`/admin/settings/${id}`} onClick={() => setOpen(false)} className={pathname.startsWith(to) && settingsTab === id ? 'on' : ''}>{l}{id === 'banners' && <em>{bannerCount}</em>}</Link>)}</div>}
          </div>
        ) : <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><i><Ico n={ic} size={19} /></i>{label}{isSoon(me, to) && <em style={{ marginLeft: 'auto', fontSize: 10, opacity: .7 }}>soon</em>}</NavLink>)}</section>)}</nav>
        <a className="view-site" href="/" target="_blank" rel="noreferrer">View storefront</a>
      </aside>
      {open && <div className="side-back" onClick={() => setOpen(false)} />}
      <div className="main">
        <div className="top-wrap">
        {settings?.maintenance && (
          <div className="mt-banner" role="status">
            <span className="mt-dot" aria-hidden="true" />
            <b>Maintenance mode is ON</b>
            <span className="mt-txt">· customers see a "be right back" page.</span>
            {can('settings') && <Link to="/admin/settings/shipping?focus=maintenance">Turn off</Link>}
          </div>
        )}
        <header className="top">
          <button className="burger2" onClick={() => setOpen(true)} aria-label="Menu"><Ico n="menu" size={20} /></button>
          <div className="crumb">{currentPage?.[2] || 'Admin'}</div>
          {NOTIFICATIONS && (can('orders') || can('reviews')) && <Bell />}
          <UserMenu me={me} logout={logout} />
        </header>
        </div>
        <div className="content"><Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/orders" element={<Guard perm="orders"><Orders /></Guard>} />
            <Route path="/admin/customers" element={<Guard perm="orders" soon="/admin/customers"><Customers /></Guard>} />
            <Route path="/admin/products" element={<Guard perm="products"><Products /></Guard>} />
            <Route path="/admin/categories" element={<Guard perm="categories"><Categories /></Guard>} />
            <Route path="/admin/reviews" element={<Guard perm="reviews" soon="/admin/reviews"><Reviews /></Guard>} />
            <Route path="/admin/blog" element={<Guard perm="blog" soon="/admin/blog"><Blog /></Guard>} />
            <Route path="/admin/transactions" element={<Guard perm="orders" soon="/admin/transactions"><Transactions /></Guard>} />
            <Route path="/admin/seasons" element={<Guard perm="settings"><Seasons /></Guard>} />
            <Route path="/admin/free-gifts" element={<Guard perm="products"><FreeGifts /></Guard>} />
            <Route path="/admin/coupons" element={<Guard perm="coupons" soon="/admin/coupons"><Coupons /></Guard>} />
            <Route path="/admin/subscribers" element={<Guard perm="subscribers" soon="/admin/subscribers"><Subscribers /></Guard>} />
            <Route path="/admin/admins" element={<Guard perm="super"><Admins /></Guard>} />
            <Route path="/admin/settings" element={<Navigate to="/admin/settings/store" replace />} />
            <Route path="/admin/settings/:section" element={<Guard perm="settings"><Settings /></Guard>} />
            {NOTIFICATIONS && <Route path="/admin/notifications" element={<Guard perm={can('orders') ? 'orders' : 'reviews'}><Notifications /></Guard>} />}
            <Route path="/admin/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/admin" />} />
          </Routes></Suspense>
        </div>
        <footer className="adm-foot">© {new Date().getFullYear()} {brandName}. All rights reserved.</footer>
      </div>
      <div className="atoasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`atoast ${t.type}`} role="status"><span className="ti"><Ico n={t.type === 'error' ? 'close' : 'check'} size={15} /></span><p>{t.msg}</p><button onClick={() => dismiss(t.id)} aria-label="Close"><Ico n="close" size={14} /></button><i /></div>)}</div>
    </div>
  )
}

// bell with the number of new orders: click opens a small panel with the latest ones and a "View all" link;
// checks for new orders every minute while the tab is open
function Bell() {
  const { reload, notify } = useAdmin()
  const { list, unread, seen, markAllRead } = useOrderNotices()
  useStatusWatcher()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const prev = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) reload() }, 60000)
    return () => clearInterval(t)
  }, [reload])
  useEffect(() => {
    if (prev.current != null && unread.length > prev.current && unread[0]) notify(`${unread[0].title} · ${unread[0].sub}`)
    prev.current = unread.length
  }, [unread.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', off); document.addEventListener('touchstart', off)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', off); document.removeEventListener('touchstart', off) }
  }, [open])
  const n = unread.length
  return (
    <div className="bell-wrap" ref={ref}>
      <button type="button" className="bell" aria-haspopup="true" aria-expanded={open} aria-label={n ? `${n} new notifications` : 'Notifications'} onClick={() => { setOpen((v) => !v); if (!open) reload() }}>
        <Svg n="bell" size={20} />
        {n > 0 && <span className="bell-n">{n > 99 ? '99+' : n}</span>}
      </button>
      {open && (
        <div className="bell-pop" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <b>Notifications</b>
            <button type="button" disabled={!n} onClick={markAllRead}>Mark all read</button>
          </div>
          {!unread.length && <p className="bell-empty">{list.length ? 'You are all caught up.' : 'Nothing yet.'}</p>}
          <div className="bell-list">
          {unread.slice(0, 30).map((n) => (
            <Link key={n.key} to={n.to} className={`bell-item${n.at > seen ? ' new' : ''} t-${n.type}`}>
              <span className="bell-dot" aria-hidden="true" />
              <span className="bell-txt"><b>{n.title}</b><small>{n.sub}</small></span>
              <time>{timeAgo(n.at)}</time>
            </Link>
          ))}
          </div>
          <Link to="/admin/notifications" className="bell-all">View all notifications</Link>
        </div>
      )}
    </div>
  )
}

function UserMenu({ me, logout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', off); document.addEventListener('touchstart', off)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', off); document.removeEventListener('touchstart', off) }
  }, [open])
  return (
    <div className="who" ref={ref}>
      <button type="button" className="who-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="av">{me.photo ? <img src={me.photo} alt="" /> : (me.name || '?')[0].toUpperCase()}</span>
        <i className="who-dot" aria-hidden="true" />
        <span className="sr-only">{me.name}, account menu</span>
      </button>
      {open && (
        <div className="who-menu" role="menu">
          <div className="who-head"><b>{me.name}</b><small>{me.role === 'developer' ? 'Developer' : me.role === 'super' ? 'Super admin' : 'Sub admin'} · {me.email}</small></div>
          <Link to="/admin/profile" role="menuitem">My profile</Link>
          <button type="button" role="menuitem" className="out" onClick={() => { setOpen(false); logout() }}>Log out</button>
        </div>
      )}
    </div>
  )
}

export default function AdminApp() { return <AdminProvider><Shell /></AdminProvider> }
