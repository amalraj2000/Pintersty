import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Reveal } from './hooks.jsx'
import { Icon, Social } from './Icons.jsx'

function Col({ title, children, cls = '', open: o = false, noToggle }) {
  const [open, setOpen] = useState(o)
  return (
    <div className={`fc ${cls} ${open ? 'open' : ''}`}>
      <button className="fc-h" onClick={() => !noToggle && setOpen(!open)}><span>{title}</span><i><Icon n={open ? 'minus' : 'plus'} size={14} sw={2.4} /></i></button>
      <div className="fc-body">{children}</div>
    </div>
  )
}

export default function Footer() {
  const [done, setDone] = useState(false)
  return (
    <footer className="footer">
      <svg className="fwave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden><path style={{ fill: "var(--coral)" }} d="M0 50C200 110 430 -10 720 40S1200 100 1440 30V90H0Z" fill="#F65B6D" /></svg>
      <div className="fbody">
        <Reveal className="container fgrid">
          <div className="fnews">
            <h4 className="fh wavy">Our Newsletter <span>✦</span></h4>
            <p>Be the first one to know about discounts, offers and events. Unsubscribe whenever you like</p>
            {done ? <p><b>Thanks! 💗 Check your inbox.</b></p> : <form className="news" onSubmit={(e) => { e.preventDefault(); setDone(true) }}><input type="email" required placeholder="Enter your email" /><button>Send</button></form>}
          </div>
          <Col title="Support & Policies" cls="fsup">
            <Link to="/policies/privacy">Privacy Policy</Link><Link to="/policies/terms">Terms &amp; Conditions</Link><Link to="/policies/returns">Return &amp; Refund</Link><Link to="/policies/shipping">Shipping and Delivery</Link>
          </Col>
          <Col title="Explore More" cls="fexp">
            <Link to="/about">About</Link><Link to="/blog">Blog</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link><Link to="/track-order">Track order</Link>
          </Col>
          <Col title="Connect With Us" cls="fcon">
            <div className="fsocial"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div>
          </Col>
          <div className="fbrand">
            <Logo size="sm" tone="white" tag={false} />
            <p>Crafting cheerful, high-quality gifts and stationery that add joy, personality, and lasting memories to everyday life.</p>
            <h4 className="fh wavy d-only">Connect With Us</h4>
            <div className="fsocial d-only"><a href="#" aria-label="Pinterest">{Social.Pinterest}</a><a href="#" aria-label="Instagram">{Social.Instagram}</a><a href="#" aria-label="YouTube">{Social.YouTube}</a></div>
          </div>
          <div className="fmascot"><div className="lt"><span className="madi">Little</span> <b>things<br />big joy</b></div><span className="bear" aria-hidden>🧸</span></div>
        </Reveal>
        <div className="copy">© {new Date().getFullYear()}, Pintersty All rights reserved</div>
      </div>
    </footer>
  )
}
