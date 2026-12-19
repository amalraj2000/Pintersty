import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Header, { MobileBar } from './components/Header.jsx'
import WhatsApp from './components/WhatsApp.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import AuthModal from './components/AuthModal.jsx'
import { PageLoader } from './components/Skeleton.jsx'
import { useStore } from './context/Store.jsx'
import { settings } from './data/products.js'
import { Icon } from './components/Icons.jsx'

import Home from './pages/Home.jsx'
import Collection from './pages/Collection.jsx'
import Product from './pages/Product.jsx'
import Search from './pages/Search.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import { Login, Account, Wishlist, TrackOrder } from './pages/Account.jsx'
import { About, Contact, FAQ, Policy, Blog, BlogPost, NotFound } from './pages/Static.jsx'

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

export default function App() {
  const { pathname } = useLocation()
  const { toast } = useStore()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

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
      <main>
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
