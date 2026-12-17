import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Art } from '../components/ProductCard.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useStore } from '../context/Store.jsx'
import { byHandle, catBySlug, products, discount, money } from '../data/products.js'
import { NotFound } from './Static.jsx'

export default function Product() {
  const { handle } = useParams()
  const p = byHandle(handle)
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qty, setQty] = useState(1)
  const nav = useNavigate()
  if (!p) return <NotFound />
  const cat = catBySlug(p.category)
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4)
  return (
    <div className="container section">
      <div className="crumbs"><Link to="/">Home</Link> / <Link to={`/collections/${cat.slug}`}>{cat.name}</Link> / {p.name}</div>
      <div className="pdp">
        <Art p={p} big />
        <div>
          <h1>{p.name}</h1>
          <div className="rating">★ {p.rating} <small>({p.reviews} reviews)</small></div>
          <div className="price big"><s>{money(p.mrp)}</s> <b>{money(p.price)}</b> <span className="badge inline">-{discount(p)}%</span></div>
          <small className="muted">Taxes included. Shipping calculated at checkout.</small>
          <p>{p.description}</p>
          {p.soldOut ? <button className="btn block" disabled>Sold out</button> : (
            <>
              <div className="qty lg"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button onClick={() => setQty(qty + 1)}>+</button></div>
              <div className="pdp-cta">
                <button className="btn" onClick={() => addToCart(p.id, qty)}>Add to cart</button>
                <button className="btn ghost" onClick={() => { addToCart(p.id, qty, false); nav('/checkout') }}>Buy it now</button>
                <button className="btn ghost icon" onClick={() => toggleWish(p.id)}>{wishlist.includes(p.id) ? '♥' : '♡'}</button>
              </div>
            </>
          )}
          <ul className="facts"><li>🚚 Free shipping above ₹1,499</li><li>↩️ 7-day easy returns</li><li>🎁 Gift-wrap friendly</li></ul>
        </div>
      </div>
      {related.length > 0 && <><h2 className="page-h" style={{ marginTop: 48 }}>You may also love</h2><div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></>}
    </div>
  )
}
