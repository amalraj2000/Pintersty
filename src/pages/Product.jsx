import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Art } from '../components/ProductCard.jsx'
import DropSelect from '../components/DropSelect.jsx'
import { ProductRow, Explore, ClientSays, TrustStrip, Head } from '../components/Sections.jsx'
import { BannerSmall } from '../components/Banners.jsx'
import { Icon } from '../components/Icons.jsx'
import { useStore } from '../context/Store.jsx'
import { byHandle, catBySlug, products, money, FREE_SHIP } from '../data/products.js'
import { NotFound } from './Static.jsx'
import { approvedFor, addReview } from '../data/reviews.js'

function Reviews({ p }) {
  const [list, setList] = useState(() => approvedFor(p.id))
  const [f, setF] = useState({ name: '', rating: 5, text: '' })
  const [sent, setSent] = useState(false)
  useEffect(() => { setList(approvedFor(p.id)); setSent(false) }, [p.id])
  const avg = list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1) : null
  const submit = (e) => { e.preventDefault(); addReview({ productId: p.id, ...f }); setSent(true); setF({ name: '', rating: 5, text: '' }) }
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)
  return (
    <section className="container revs">
      <h2>Customer reviews {avg && <small>★ {avg} · {list.length} review{list.length > 1 ? 's' : ''}</small>}</h2>
      <div className="revs-grid">
        <div>{list.length ? list.map((r) => <div className="rev" key={r.id}><b>{r.name}</b><span className="stars">{stars(r.rating)}</span><p>{r.text}</p></div>) : <p className="muted">No reviews yet. Be the first to share your thoughts!</p>}</div>
        <form className="rev-form" onSubmit={submit}>
          <h3>Write a review</h3>
          {sent ? <p className="ok">Thank you! Your review will appear once it is approved. 💗</p> : <>
            <input required placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <DropSelect
              variant="field"
              label="Rating"
              value={f.rating}
              options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${stars(n)} (${n}/5)` }))}
              onChange={(v) => setF({ ...f, rating: Number(v) })}
            />
            <textarea required rows={3} placeholder="Tell us what you think" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
            <button className="btn">Submit review</button></>}
        </form>
      </div>
    </section>
  )
}

function Acc({ title, open: o, children }) {
  const [open, setOpen] = useState(!!o)
  return (
    <div className={`acc2 ${open ? 'open' : ''}`}>
      <button onClick={() => setOpen(!open)}><span>{title}</span><Icon n="chevD" size={18} /></button>
      <div className="acc2-b"><div><hr />{children}</div></div>
    </div>
  )
}

export default function Product() {
  const { handle } = useParams()
  const p = byHandle(handle)
  const { addToCart, toggleWish, wishlist } = useStore()
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const nav = useNavigate()
  useEffect(() => { setImg(0); setQty(1); document.body.classList.add('pdp-page'); return () => document.body.classList.remove('pdp-page') }, [handle])
  if (!p) return <NotFound />
  const cat = catBySlug(p.category)
  const related = products.filter((x) => x.id !== p.id).sort((a, b) => (a.category === p.category ? -1 : 1) - (b.category === p.category ? -1 : 1)).slice(0, 8)
  const share = async () => { try { await navigator.share({ title: p.name, url: location.href }) } catch { navigator.clipboard?.writeText(location.href) } }
  return (
    <>
      <div className="container pdp">
        <div className="gal">
          <div className="thumbs">{[0, 1, 2, 3].map((i) => <button key={i} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}><Art p={p} variant={i} /></button>)}</div>
          <div className="main-img">
            <Art p={p} big variant={img} eager />
            <button className="g-arrow l" onClick={() => setImg((img + 3) % 4)} aria-label="Previous"><Icon n="chevR" size={18} style={{ transform: 'scaleX(-1)' }} /></button>
            <button className="g-arrow r" onClick={() => setImg((img + 1) % 4)} aria-label="Next"><Icon n="chevR" size={18} /></button>
          </div>
        </div>
        <div className="pinfo">
          <div className="ptitle"><h1>{p.name}</h1>
            <div className="pact"><button className={wishlist.includes(p.id) ? 'on' : ''} onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Icon n="heart" size={20} fill={wishlist.includes(p.id) ? 'currentColor' : 'none'} /></button><button onClick={share} aria-label="Share"><Icon n="share" size={20} /></button></div></div>
          <div className="pp"><b>{money(p.price)}</b>{p.mrp > p.price && <s>{money(p.mrp)}</s>}</div>
          <p className="tax">Inclusive of all taxes</p>
          <p className={`stock ${p.soldOut ? 'out' : ''}`}><i />{p.soldOut ? 'Out of stock' : 'In stock'}</p>
          {!p.soldOut && <div className="qstep"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease"><Icon n="minus" size={16} sw={2.6} /></button><span>{qty}</span><button onClick={() => setQty(qty + 1)} aria-label="Increase"><Icon n="plus" size={16} sw={2.6} /></button></div>}
          <button className="add-main" disabled={p.soldOut} onClick={() => addToCart(p.id, qty)}>{p.soldOut ? 'Sold out' : <>Add to cart <Icon n="bag" size={22} /></>}</button>
          <button className="buy-now" disabled={p.soldOut} onClick={() => { addToCart(p.id, qty, false); nav('/checkout') }}>Buy it now</button>
          <p className="safe">Guaranteed safe checkout</p>
          <Acc title="SHIPPING & DELIVERY" open><p>Fast Delivery 3–8 Working Day (Across India)</p><p>Free Shipping on Orders Above ₹{FREE_SHIP}</p></Acc>
          <Acc title="PRODUCT DETAILS"><p>{p.description}</p><ul>{cat && <li>Category: <Link to={`/collections/${cat.slug}`}>{cat.name}</Link></li>}<li>Rated {p.rating}★ by {p.reviews} customers</li><li>Easy 7-day returns</li></ul></Acc>
        </div>
      </div>
      <TrustStrip />
      <Reviews p={p} />
      <ProductRow title="You May Also Like" list={related} />
      <Explore />
      <ClientSays />
      <BannerSmall />
      <div className="sticky-add">
        <div className="sa-art"><Art p={p} /></div>
        <div className="sa-t"><span>{p.name}</span><small>{money(p.price)}</small></div>
        <button disabled={p.soldOut} onClick={() => addToCart(p.id, qty)}>{p.soldOut ? 'Sold out' : 'Add to cart'}</button>
      </div>
    </>
  )
}
