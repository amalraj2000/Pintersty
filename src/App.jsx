import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Logo from './components/Logo.jsx'
import Header, { MobileBar } from './components/Header.jsx'
import WhatsApp from './components/WhatsApp.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import AuthModal from './components/AuthModal.jsx'
import { PageLoader, PageSkeleton } from './components/Skeleton.jsx'
import { RouteSeo } from './seo.jsx'
import { useStore } from './context/Store.jsx'
import { warmGoogle } from './components/GoogleButton.jsx'
import { getCustomerToken } from './api.js'
import { settings } from './data/products.js'
import { Icon } from './components/Icons.jsx'
import { useAutoReveal } from './components/hooks.jsx'

import Home from './pages/Home.jsx'
// everything except the home page is split into its own chunk and loaded on demand
const Collection = lazy(() => import('./pages/Collection.jsx'))
const Product = lazy(() => import('./pages/Product.jsx'))
const Search = lazy(() => import('./pages/Search.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const Checkout = lazy(() => import('./pages/Checkout.jsx'))
const Account = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Account })))
const Login = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Login })))
const OrderDetail = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.OrderDetail })))
const Wishlist = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Wishlist })))
const Static = (name) => lazy(() => import('./pages/Static.jsx').then((m) => ({ default: m[name] })))
const About = Static('About'), Contact = Static('Contact'), FAQ = Static('FAQ'), Policy = Static('Policy'), Blog = Static('Blog'), BlogPost = Static('BlogPost'), NotFound = Static('NotFound')

const skeletonFor = (path) => (path === '/' ? 'home' : path.startsWith('/collections') || path.startsWith('/search') ? 'collection' : path.startsWith('/products') ? 'product' : 'generic')

// warm the other page chunks once the browser is idle so navigation feels instant
const prefetchPages = () => {
  const go = () => [() => import('./pages/Collection.jsx'), () => import('./pages/Product.jsx'), () => import('./pages/Cart.jsx'), () => import('./pages/Account.jsx'), () => import('./pages/Static.jsx'), () => import('./pages/Checkout.jsx')].forEach((f) => f().catch(() => {}))
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500)
}
if (typeof window !== 'undefined' && !location.pathname.startsWith('/admin')) window.addEventListener('load', prefetchPages, { once: true })
// the Google login is fetched as soon as the page has loaded (not when the popup opens), unless the visitor is already logged in
if (typeof window !== 'undefined' && !location.pathname.startsWith('/admin') && !getCustomerToken()) window.addEventListener('load', () => warmGoogle(), { once: true })

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

function RouteProgress({ pathname }) {
  const [active, setActive] = useState(false)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setActive(true)
    const t = setTimeout(() => setActive(false), 320)
    return () => clearTimeout(t)
  }, [pathname])

  if (!active) return null
  return <div className="route-bar" aria-hidden="true" />
}

export default function App({ ready = true, catalogVersion = 0 }) {
  const { pathname } = useLocation()
  const { toast, dismissToast } = useStore()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  useAutoReveal(pathname + (ready ? '1' : '0'))
  useEffect(() => { document.body.classList.toggle('is-home', (['/', '/search'].includes(pathname) || pathname.startsWith('/collections/') || pathname.startsWith('/products/'))); return () => document.body.classList.remove('is-home') }, [pathname])
  const admin = pathname.startsWith('/admin')
  if (admin) {
    return (
      <>
        <RouteProgress pathname={pathname} />
        <Suspense fallback={<PageLoader full />}>
          <AdminApp />
        </Suspense>
      </>
    )
  }

  if (settings.maintenance) {
    const wa = String(settings.whatsapp || '').replace(/\D/g, '')
    return (
      <div className="maint">
        <i className="mt-bub b1" /><i className="mt-bub b2" /><i className="mt-bub b3" />
        <i className="mt-sp s1">✦</i><i className="mt-sp s2">♥</i><i className="mt-sp s3">✦</i><i className="mt-sp s4">♥</i>
        <div className="mt-card">
          <Logo size="lg" />
          <div className="mt-art" aria-hidden="true">
            <svg viewBox="0 0 160 140" width="100%" height="100%">
              <ellipse cx="80" cy="128" rx="46" ry="7" fill="#e6287c" opacity=".12" />
              <g className="mt-gift">
                <rect x="38" y="64" width="84" height="58" rx="10" fill="#ffd1e6" stroke="#e6287c" strokeWidth="4" />
                <rect x="30" y="48" width="100" height="22" rx="8" fill="#fff" stroke="#e6287c" strokeWidth="4" />
                <path d="M80 48v74" stroke="#e6287c" strokeWidth="4" />
                <path className="mt-bow" d="M80 48c-8-20-30-18-26-6 3 9 18 8 26 6zM80 48c8-20 30-18 26-6-3 9-18 8-26 6z" fill="#ff8fbd" stroke="#e6287c" strokeWidth="4" strokeLinejoin="round" />
              </g>
            </svg>
          </div>
          <h1>We'll be right back</h1>
          <p>{settings.storeName} is getting a little makeover. We're adding cute new things and will be open again very soon.</p>
          <div className="mt-bar" aria-hidden="true"><b /></div>
          <div className="mt-links">
            {settings.email && <a href={`mailto:${settings.email}`}><Icon n="mail" size={16} /> {settings.email}</a>}
            {wa && <a href={`https://wa.me/${wa.length === 10 ? '91' + wa : wa}`} target="_blank" rel="noreferrer"><Icon n="chat" size={16} /> WhatsApp us</a>}
          </div>
        </div>
      </div>
    )
  }

  const bare = pathname === '/checkout'

  return (
    <>
      <RouteProgress pathname={pathname} />
      <RouteSeo version={ready ? catalogVersion : -1} />
      {!ready && <PageLoader full />}
      {!bare && <Header />}
      <main key={pathname} className="page-in">
        <Suspense fallback={<PageLoader />}>
        {!ready ? null : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collections/:slug" element={<Collection />} />
          <Route path="/products/:handle" element={<Product />} />
          <Route path="/search" element={<Search />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/orders/:id" element={<OrderDetail />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/policies/:kind" element={<Policy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        )}
        </Suspense>
      </main>
      {!bare && <Footer />}
      <CartDrawer />
      <AuthModal />
      {!bare && <MobileBar />}
      {!bare && <WhatsApp />}
      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast}>
          {(() => { const bad = /^(please|could not|couldn|sorry|only|no |enter|invalid)/i.test(toast); return <span className={`ti${bad ? ' bad' : ''}`}><Icon n={bad ? 'close' : 'check'} size={15} sw={2.4} /></span> })()}
          <p>{toast}</p>
          <button type="button" onClick={dismissToast} aria-label="Close"><Icon n="close" size={14} /></button>
        </div>
      )}
    </>
  )
}
