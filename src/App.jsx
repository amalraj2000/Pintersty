import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Header, { MobileBar } from './components/Header.jsx'
import WhatsApp from './components/WhatsApp.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import AuthModal from './components/AuthModal.jsx'
import { PageLoader, PageSkeleton } from './components/Skeleton.jsx'
import { useStore } from './context/Store.jsx'
import { settings } from './data/products.js'
import { Icon } from './components/Icons.jsx'
import { useAutoReveal, useClickFx } from './components/hooks.jsx'

import Home from './pages/Home.jsx'
// everything except the home page is split into its own chunk and loaded on demand
const Collection = lazy(() => import('./pages/Collection.jsx'))
const Product = lazy(() => import('./pages/Product.jsx'))
const Search = lazy(() => import('./pages/Search.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const Checkout = lazy(() => import('./pages/Checkout.jsx'))
const Account = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Account })))
const Login = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Login })))
const Wishlist = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.Wishlist })))
const TrackOrder = lazy(() => import('./pages/Account.jsx').then((m) => ({ default: m.TrackOrder })))
const Static = (name) => lazy(() => import('./pages/Static.jsx').then((m) => ({ default: m[name] })))
const About = Static('About'), Contact = Static('Contact'), FAQ = Static('FAQ'), Policy = Static('Policy'), Blog = Static('Blog'), BlogPost = Static('BlogPost'), NotFound = Static('NotFound')

const skeletonFor = (path) => (path === '/' ? 'home' : path.startsWith('/collections') || path.startsWith('/search') ? 'collection' : path.startsWith('/products') ? 'product' : 'generic')

// warm the other page chunks once the browser is idle so navigation feels instant
const prefetchPages = () => {
  const go = () => [() => import('./pages/Collection.jsx'), () => import('./pages/Product.jsx'), () => import('./pages/Cart.jsx'), () => import('./pages/Account.jsx'), () => import('./pages/Static.jsx'), () => import('./pages/Checkout.jsx')].forEach((f) => f().catch(() => {}))
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500)
}
if (typeof window !== 'undefined' && !location.pathname.startsWith('/admin')) window.addEventListener('load', prefetchPages, { once: true })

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

export default function App({ ready = true }) {
  const { pathname } = useLocation()
  const { toast } = useStore()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  useAutoReveal(pathname + (ready ? '1' : '0'))
  useClickFx()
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
    return (
      <div className="maint">
        <Icon n="sparkles" size={64} />
        <h1>We'll be right back</h1>
        <p>{settings.storeName} is getting a little makeover. Please check back soon 💗</p>
        <a href="/admin" className="maint-a">Admin</a>
      </div>
    )
  }

  const bare = pathname === '/checkout'

  return (
    <>
      <RouteProgress pathname={pathname} />
      {!bare && <Header />}
      <main key={pathname} className="page-in">
        <Suspense fallback={<PageSkeleton variant={skeletonFor(pathname)} />}>
        {!ready ? <PageSkeleton variant={skeletonFor(pathname)} /> : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collections/:slug" element={<Collection />} />
          <Route path="/products/:handle" element={<Product />} />
          <Route path="/search" element={<Search />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<Account />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/track-order" element={<TrackOrder />} />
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
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
