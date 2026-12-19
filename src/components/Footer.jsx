import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Reveal } from './hooks.jsx'
import { Icon, Social } from './Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { api } from '../api.js'
import { settings, FREE_SHIP } from '../data/products.js'

function Col({ title, children, cls = '' }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`fc2 ${cls} ${open ? 'open' : ''}`}>
      <button type="button" className="fc2-h" onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <i><Icon n={open ? 'minus' : 'plus'} size={14} sw={2.4} /></i>
      </button>
      <div className="fc2-body">{children}</div>
    </div>
  )
}

export default function Footer() {
  const { user } = useStore()
  const [done, setDone] = useState(false)
  const [email, setEmail] = useState('')
  const [subErr, setSubErr] = useState('')
  return (
    <footer className="footer2">
      <div className="footer2-glow" aria-hidden="true" />
      <div className="container">
        <Reveal className="footer2-glass">
          <div className={`f2-grid${settings.newsletterOn === false ? ' no-news' : ''}`}>
            <div className="f2-brand">
              <Logo size="sm" tone="pink" />
              <p className="f2-desc">
                {settings.storeName} brings kawaii stationery, dreamy night lamps, soft plushies, and cosy gifts together — wrapped with a story.
              </p>
              <div className="f2-social">
                <a href={settings.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest">{Social.Pinterest}</a>
                <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{Social.Instagram}</a>
                <a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{Social.YouTube}</a>
                <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">{Social.Facebook}</a>
              </div>
            </div>

            <Col title="Shop & Explore" cls="f2-shop">
              <Link to="/collections/new-arrivals">New Arrivals</Link>
              <Link to="/collections/popular">Crowd Favourites</Link>
              <Link to="/collections/gift-picks">Gift Picks</Link>
              <Link to="/collections/all">All Products</Link>
              {user && <Link to="/track-order">Track Order</Link>}
            </Col>

            <Col title="Help & Policies" cls="f2-help">
              <Link to="/about">Our Story</Link>
              <Link to="/blog">Journal & Blog</Link>
              <Link to="/faq">FAQ</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/policies/shipping">Shipping & Delivery</Link>
              <Link to="/policies/returns">Returns & Refunds</Link>
              <Link to="/policies/privacy">Privacy Policy</Link>
              <Link to="/policies/terms">Terms & Conditions</Link>
            </Col>

            {settings.newsletterOn !== false && <div className="f2-news">
              <div className="f2-news-card">
                <span className="f2-kicker">Pouch Club 🎀</span>
                <h4>Sweet drops in your inbox</h4>
                <p>First look at kawaii restocks, seasonal gift sets, and cosy desk inspo.</p>
                {done ? (
                  <div className="f2-thanks">
                    <Icon n="check" size={16} sw={2.6} /> Welcome to the Pouch Club! 💗
                  </div>
                ) : (
                  <form className="f2-form" onSubmit={async (e) => { e.preventDefault(); if (!email.trim()) return; try { await api('/api/subscribe', { method: 'POST', body: { email, source: 'footer' } }); setDone(true) } catch (err) { setSubErr(err.message) } }}>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Email address"
                    />
                    <button type="submit">Join</button>
                    {subErr && <p role="alert" className="f2-err">{subErr}</p>}
                  </form>
                )}
              </div>
            </div>}
          </div>

          <div className="f2-bottom">
            <span>© {new Date().getFullYear()} {settings.storeName}. Every gift tells a story.</span>
            <span className="f2-meta">
              Free shipping ₹{FREE_SHIP}+ · {settings.codEnabled ? 'COD available' : 'Prepaid checkout'} · 7-day easy returns · <Link to="/admin" style={{ textDecoration: 'underline' }}>Admin</Link>
            </span>
          </div>
        </Reveal>
      </div>
    </footer>
  )
}
