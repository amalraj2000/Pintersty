import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Reveal } from './hooks.jsx'
import { Icon, Social } from './Icons.jsx'
<<<<<<< HEAD

function Col({ title, children, cls = '', open: o = false, noToggle }) {
  const [open, setOpen] = useState(o)
  return (
    <div className={`fc ${cls} ${open ? 'open' : ''}`}>
      <button className="fc-h" onClick={() => !noToggle && setOpen(!open)}><span>{title}</span><i><Icon n={open ? 'minus' : 'plus'} size={14} sw={2.4} /></i></button>
      <div className="fc-body">{children}</div>
=======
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
>>>>>>> development
    </div>
  )
}

export default function Footer() {
  const [done, setDone] = useState(false)
<<<<<<< HEAD
  return (
    <footer className="footer">
      <svg className="fwave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden><path style={{ fill: "var(--coral)" }} d="M0 50C200 110 430 -10 720 40S1200 100 1440 30V90H0Z" fill="#F65B6D" /></svg>
      <div className="fbody">
        <Reveal className="container fgrid">
          <div className="fnews">
            <h4 className="fh wavy">Join the Pouch Club <span>✦</span></h4>
            <p>Get first dibs on new drops and little offers. Unsubscribe any time.</p>
            {done ? <p><b>Thanks! 💗 Check your inbox.</b></p> : <form className="news" onSubmit={(e) => { e.preventDefault(); setDone(true) }}><input type="email" required placeholder="Enter your email" /><button>Send</button></form>}
          </div>
          <Col title="Help & Policies" cls="fsup">
            <Link to="/policies/privacy">Privacy Policy</Link><Link to="/policies/terms">Terms &amp; Conditions</Link><Link to="/policies/returns">Return &amp; Refund</Link><Link to="/policies/shipping">Shipping and Delivery</Link>
          </Col>
          <Col title="Discover" cls="fexp">
            <Link to="/about">About</Link><Link to="/blog">Blog</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link><Link to="/track-order">Track order</Link>
          </Col>
          <Col title="Connect With Us" cls="fcon">
            <div className="fsocial"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div>
          </Col>
          <div className="fbrand">
            <Logo size="sm" tone="white" tag={false} />
            <p>Pintersty brings cute stationery, plushies, charms and cosy gifts together, wrapped with a story.</p>
            <h4 className="fh wavy d-only">Connect With Us</h4>
            <div className="fsocial d-only"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div>
          </div>
          <div className="fmascot"><div className="lt"><span className="madi">Gifts</span> <b>with a<br />story</b></div><span className="bear" aria-hidden>🧸</span></div>
        </Reveal>
        <div className="copy">© {new Date().getFullYear()}, Pintersty All rights reserved</div>
=======
  const [email, setEmail] = useState('')
  return (
    <footer className="footer2">
      <div className="footer2-glow" aria-hidden="true" />
      <div className="container">
        <Reveal className="footer2-glass">
          <div className="f2-grid">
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
              <Link to="/track-order">Track Order</Link>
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

            <div className="f2-news">
              <div className="f2-news-card">
                <span className="f2-kicker">Pouch Club 🎀</span>
                <h4>Sweet drops in your inbox</h4>
                <p>First look at kawaii restocks, seasonal gift sets, and cosy desk inspo.</p>
                {done ? (
                  <div className="f2-thanks">
                    <Icon n="check" size={16} sw={2.6} /> Welcome to the Pouch Club! 💗
                  </div>
                ) : (
                  <form className="f2-form" onSubmit={(e) => { e.preventDefault(); if (email.trim()) setDone(true) }}>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Email address"
                    />
                    <button type="submit">Join</button>
                  </form>
                )}
              </div>
            </div>
          </div>

          <div className="f2-bottom">
            <span>© {new Date().getFullYear()} {settings.storeName}. Every gift tells a story.</span>
            <span className="f2-meta">
              Free shipping ₹{FREE_SHIP}+ · {settings.codEnabled ? 'COD available' : 'Prepaid checkout'} · 7-day easy returns
            </span>
          </div>
        </Reveal>
>>>>>>> development
      </div>
    </footer>
  )
}
