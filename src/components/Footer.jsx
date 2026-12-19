import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from './hooks.jsx'
import Logo from './Logo.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { api } from '../api.js'
import { settings } from '../data/products.js'

export default function Footer() {
  const { user } = useStore()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')
  const sub = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    try { await api('/api/subscribe', { method: 'POST', body: { email, source: 'footer' } }); setDone(true) } catch (x) { setErr(x.message) }
  }
  return (
    <footer className="ft">
      <div className="container">
        {settings.newsletterOn !== false && (
          <div className="ft-news">
            <div><h3>Sweet drops in your inbox 🎀</h3><p>First look at kawaii restocks, seasonal gift sets and cosy desk inspo.</p></div>
            {done ? <div className="ft-thanks"><Icon n="check" size={18} sw={2.6} /> Welcome to the Pouch Club! 💗</div> : (
              <form onSubmit={sub}>
                <input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} placeholder="Your email address" aria-label="Email address" />
                <button type="submit">Join</button>
                {err && <p role="alert" className="ft-err">{err}</p>}
              </form>
            )}
          </div>
        )}
        <Reveal className="ft-grid">
          <div className="ft-brand">
            <Logo size="sm" tone="white" />
            <p>{settings.storeName} brings kawaii stationery, dreamy night lamps, soft plushies and cosy gifts together, wrapped with a story.</p>
            <div className="ft-social">
              <a href={settings.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">{Social.Pinterest}</a>
              <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{Social.Instagram}</a>
              <a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{Social.YouTube}</a>
              <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">{Social.Facebook}</a>
            </div>
          </div>
          <div className="ft-col"><h4>Shop & Explore</h4>
            <Link to="/collections/new-arrivals">New Arrivals</Link><Link to="/collections/popular">Crowd Favourites</Link><Link to="/collections/gift-picks">Gift Picks</Link><Link to="/collections/all">All Products</Link>{user && <Link to="/track-order">Track Order</Link>}
          </div>
          <div className="ft-col"><h4>Explore More</h4>
            <Link to="/about">About</Link><Link to="/blog">Blog</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link>
          </div>
          <div className="ft-col"><h4>Help & Policies</h4>
            <Link to="/policies/shipping">Shipping & Delivery</Link><Link to="/policies/returns">Returns & Refunds</Link><Link to="/policies/privacy">Privacy Policy</Link><Link to="/policies/terms">Terms & Conditions</Link>
          </div>
        </Reveal>
        <div className="ft-bottom">© {new Date().getFullYear()} <b>{settings.storeName}</b></div>
      </div>
    </footer>
  )
}
