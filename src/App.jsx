import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Header, { MobileBar } from './components/Header.jsx'
import EmailPopup from './components/EmailPopup.jsx'
import WhatsApp from './components/WhatsApp.jsx'
import Theme from './components/Theme.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import { useStore } from './context/Store.jsx'
import Home from './pages/Home.jsx'
import Collection from './pages/Collection.jsx'
import Product from './pages/Product.jsx'
import Search from './pages/Search.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import AdminApp from './admin/AdminApp.jsx'
import { settings } from './data/products.js'
import { Login, Account, Wishlist, TrackOrder } from './pages/Account.jsx'
import { About, Contact, FAQ, Policy, NotFound, Blog, BlogPost } from './pages/Static.jsx'

export default function App() {
  const { pathname } = useLocation()
  const { toast } = useStore()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const admin = pathname.startsWith('/admin')
  if (admin) return <AdminApp />
  if (settings.maintenance) return <div className="maint"><span>🛠️</span><h1>We'll be right back</h1><p>{settings.storeName} is getting a little makeover. Please check back soon 💗</p><a href="/admin" className="maint-a">Admin</a></div>
  const bare = pathname === '/checkout'
  return (
    <>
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
      {!bare && <MobileBar />}
      {!bare && <EmailPopup />}
      {!bare && <WhatsApp />}
      {!bare && <Theme />}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
