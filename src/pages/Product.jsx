import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import { Icon } from '../components/Icons.jsx'
import { LazyImage } from '../components/Skeleton.jsx'
import { productImg } from '../data/images.js'
import { useStore } from '../context/Store.jsx'
import { approvedFor } from '../data/reviews.js'
import { byHandle, money, products } from '../data/products.js'
import { NotFound } from './Static.jsx'

export default function Product() {
  const { handle } = useParams()
  const product = byHandle(handle)
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qty, setQty] = useState(1)
  const [activeImg, setActiveImg] = useState(0)
  const [activeColor, setActiveColor] = useState(0)

  useEffect(() => {
    setActiveImg(0)
    setActiveColor(0)
    setQty(1)
  }, [handle])

  if (!product) return <NotFound />

  const gallery = (Array.isArray(product.images) && product.images.length
    ? product.images
    : product.image
      ? [product.image]
      : [productImg(product)]
  ).filter(Boolean)
  const colors = Array.isArray(product.colors) ? product.colors : []
  const selectedColor = colors[activeColor]
  const currentSrc = gallery[activeImg] || productImg(product)

  const reviews = approvedFor(product.id)
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  return (
    <>
      <section className="container pdp section">
        <div className="pdp-media pdp-gallery">
          <div className="art art-photo art-big">
            <LazyImage src={currentSrc} alt={product.name} eager />
          </div>
          {gallery.length > 1 && (
            <div className="pdp-thumbs" role="tablist" aria-label="Product photos">
              {gallery.map((src, i) => (
                <button
                  key={`${i}-${src.length}-${src.slice(-16)}`}
                  type="button"
                  role="tab"
                  aria-selected={i === activeImg}
                  className={`pdp-thumb${i === activeImg ? ' on' : ''}`}
                  onClick={() => setActiveImg(i)}
                >
                  <img loading={i === 0 ? "eager" : "lazy"} decoding="async" src={src} alt={`${product.name} view ${i + 1}`} referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="pdp-info">
          <Link className="muted" to={`/collections/${product.category}`}>{product.category.replaceAll('-', ' ')}</Link>
          <h1>{product.name}</h1>
          <div className="pprice"><b className="pr">{money(product.price)}</b>{product.mrp > product.price && <s>{money(product.mrp)}</s>}</div>
          <p>{product.description || 'A lovely little find, picked to make your everyday a bit brighter.'}</p>

          {colors.length > 0 && (
            <div className="pdp-colors">
              <span className="pdp-colors-lbl">
                Color: <b>{selectedColor?.name || selectedColor?.hex || selectedColor}</b>
              </span>
              <div className="pdp-swatch-row" role="radiogroup" aria-label="Select color">
                {colors.map((c, i) => {
                  const hex = typeof c === 'string' ? c : c.hex
                  const name = typeof c === 'string' ? c : (c.name || c.hex)
                  return (
                    <button
                      key={`${hex}-${i}`}
                      type="button"
                      role="radio"
                      aria-checked={i === activeColor}
                      aria-label={name}
                      title={name}
                      className={`pdp-swatch${i === activeColor ? ' on' : ''}`}
                      onClick={() => setActiveColor(i)}
                    >
                      <span style={{ background: hex }} />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <p className="muted">{product.soldOut ? 'Currently sold out' : `${product.stock} in stock`}</p>
          <div className="pdp-buy">
            <div className="qpill"><button aria-label="Decrease quantity" onClick={() => setQty((n) => Math.max(1, n - 1))}>−</button><span>{qty}</span><button aria-label="Increase quantity" onClick={() => setQty((n) => Math.min(product.stock || 1, n + 1))}>+</button></div>
            <button className="btn pdp-add" disabled={product.soldOut} onClick={() => addToCart(product.id, qty)}>{product.soldOut ? 'Sold out' : 'Add to Cart'}</button>
            <button type="button" className={`pdp-wish ${wishlist.includes(product.id) ? 'on' : ''}`} aria-pressed={wishlist.includes(product.id)} aria-label={wishlist.includes(product.id) ? 'Remove from wishlist' : 'Add to wishlist'} title={wishlist.includes(product.id) ? 'Saved to wishlist' : 'Add to wishlist'} onClick={() => toggleWish(product.id)}><Icon n="heart" size={22} fill={wishlist.includes(product.id) ? 'currentColor' : 'none'} /></button>
          </div>
        </div>
      </section>
      <section className="container section">
        <h2 className="page-h">Reviews</h2>
        {reviews.length ? reviews.map((r) => (
          <article className="card" key={r.id}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <b>{r.name}</b>
              <span style={{ color: '#e0a100', fontSize: 14 }}>{'★'.repeat(Number(r.rating) || 5)}{'☆'.repeat(Math.max(0, 5 - (Number(r.rating) || 5)))}</span>
            </div>
            <p>{r.text}</p>
          </article>
        )) : <p className="muted">No reviews yet. Be the first to share what you think.</p>}
      </section>
      {related.length > 0 && <section className="container section"><h2 className="page-h">You may also love</h2><div className="grid">{related.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
    </>
  )
}
