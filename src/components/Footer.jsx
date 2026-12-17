import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Reveal } from './hooks.jsx'

export default function Footer() {
  const [done, setDone] = useState(false)
  return (
    <footer className="footer">
      <div className="footer-wave" aria-hidden />
      <Reveal className="container foot-grid" dir="up">
        <div>
          <Logo size="sm" tone="white" />
          <p>Crafting cheerful, high-quality gifts and stationery that add joy, personality and lasting memories to everyday life.</p>
          <h4>Connect With Us</h4>
          <div className="social"><a href="#">Pinterest</a><a href="#">Instagram</a><a href="#">YouTube</a></div>
        </div>
        <div>
          <h4>Support &amp; Policies</h4>
          <Link to="/policies/privacy">Privacy Policy</Link><Link to="/policies/terms">Terms &amp; Conditions</Link><Link to="/policies/returns">Return &amp; Refund</Link><Link to="/policies/shipping">Shipping and Delivery</Link>
          <h4 className="mt">Explore More</h4>
          <Link to="/about">About</Link><Link to="/blog">Blog</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link><Link to="/track-order">Track order</Link>
        </div>
        <div>
          <h4>Our Newsletter</h4>
          <p>Be the first one to know about discounts, offers and events. Unsubscribe whenever you like.</p>
          {done ? <p><b>Thanks! 💗 Check your inbox.</b></p> : <form className="news" onSubmit={(e) => { e.preventDefault(); setDone(true) }}><input type="email" required placeholder="Enter your email" /><button className="btn small">Send</button></form>}
        </div>
      </Reveal>
      <div className="big-words" aria-hidden><span>Little</span><span>things</span><span>big joy</span><em className="teddy">🧸</em></div>
      <div className="copy">© {new Date().getFullYear()}, Pintersty · All rights reserved</div>
    </footer>
  )
}
