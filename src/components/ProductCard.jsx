import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import { discount, money } from '../data/products.js'
import { Reveal } from './hooks.jsx'

export function Art({ p, big }) {
  return (
    <div className={`art ${big ? 'art-big' : ''}`} style={{ background: `radial-gradient(circle at 30% 25%, #fff8 0, transparent 55%), ${p.bg}` }}>
      <span className="art-emoji">{p.emoji}</span>
      <span className="art-alt" style={{ background: p.bg }}>{p.emoji}{p.emoji}{p.emoji}</span>
    </div>
  )
}

function QuickView({ p, onClose }) {
  const { addToCart } = useStore()
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Close">✕</button>
        <Art p={p} />
        <div className="qv-info">
          <h3>{p.name}</h3>
          <div className="price"><s>{money(p.mrp)}</s> <b>{money(p.price)}</b></div>
          <p>{p.description}</p>
          <button className="btn block" disabled={p.soldOut} onClick={() => { addToCart(p.id); onClose() }}>{p.soldOut ? 'Sold out' : 'Add to cart'}</button>
          <Link to={`/products/${p.handle}`} onClick={onClose} className="link">View full details</Link>
        </div>
      </div>
    </div>
  )
}

export default function ProductCard({ p, delay = 0 }) {
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qv, setQv] = useState(false)
  const liked = wishlist.includes(p.id)
  return (
    <Reveal className="card" delay={delay}>
      <div className="card-media">
        <Link to={`/products/${p.handle}`}><Art p={p} /></Link>
        {p.soldOut ? <span className="badge dark">Sold out</span> : <span className="badge">-{discount(p)}% Sale</span>}
        <div className="card-actions">
          <button className={`round ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label="Wishlist">{liked ? '♥' : '♡'}</button>
          <button className="round" onClick={() => setQv(true)} aria-label="Quick view">👁</button>
        </div>
      </div>
      <Link to={`/products/${p.handle}`} className="card-name">{p.name}</Link>
      <div className="price"><s>{money(p.mrp)}</s> <b>{money(p.price)}</b></div>
      <button className="btn small block outline-pink" disabled={p.soldOut} onClick={() => addToCart(p.id)}>{p.soldOut ? 'Sold out' : 'Add to cart'}</button>
      {qv && <QuickView p={p} onClose={() => setQv(false)} />}
    </Reveal>
  )
}
