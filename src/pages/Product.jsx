import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard, { Art } from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { approvedFor } from '../data/reviews.js'
import { byHandle, money, products } from '../data/products.js'
import { NotFound } from './Static.jsx'

export default function Product() {
  const { handle } = useParams()
  const product = byHandle(handle)
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qty, setQty] = useState(1)
  if (!product) return <NotFound />
  const reviews = approvedFor(product.id)
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
  return (
    <>
      <section className="container pdp section">
        <div className="pdp-media"><Art p={product} big eager /></div>
        <div className="pdp-info">
          <Link className="muted" to={`/collections/${product.category}`}>{product.category.replaceAll('-', ' ')}</Link>
          <h1>{product.name}</h1>
          <div className="pprice"><b>{money(product.price)}</b>{product.mrp > product.price && <s>{money(product.mrp)}</s>}</div>
          <p>{product.description || 'A lovely little find, picked to make your everyday a bit brighter.'}</p>
          <p className="muted">{product.soldOut ? 'Currently sold out' : `${product.stock} in stock`}</p>
          <div className="qty"><div className="qpill"><button aria-label="Decrease quantity" onClick={() => setQty((n) => Math.max(1, n - 1))}>−</button><span>{qty}</span><button aria-label="Increase quantity" onClick={() => setQty((n) => Math.min(product.stock || 1, n + 1))}>+</button></div></div>
          <button className="btn block" disabled={product.soldOut} onClick={() => addToCart(product.id, qty)}>{product.soldOut ? 'Sold out' : 'Add to Pouch'}</button>
          <button className="btn ghost block" onClick={() => toggleWish(product.id)}><Icon n="heart" size={18} /> {wishlist.includes(product.id) ? 'Saved to wishlist' : 'Add to wishlist'}</button>
        </div>
      </section>
      <section className="container section"><h2 className="page-h">Reviews</h2>{reviews.length ? reviews.map((r) => <article className="card" key={r.id}><b>{r.name}</b><p>{r.text}</p></article>) : <p className="muted">No reviews yet. Be the first to share what you think.</p>}</section>
      {related.length > 0 && <section className="container section"><h2 className="page-h">You may also love</h2><div className="grid">{related.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
    </>
  )
}
