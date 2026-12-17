import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../context/Store.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { products, money } from '../data/products.js'

export function Login() {
  const { login, user } = useStore()
  const [mode, setMode] = useState('login')
  const nav = useNavigate()
  if (user) return <Navigate to="/account" />
  const submit = (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    login({ name: f.name || f.email.split('@')[0], email: f.email }); nav('/account')
  }
  return (
    <div className="container section narrow">
      <h1 className="page-h">{mode === 'login' ? 'Log in' : 'Create account'}</h1>
      <form onSubmit={submit} className="stack">
        {mode === 'signup' && <input name="name" required placeholder="Full name" />}
        <input name="email" type="email" required placeholder="Email" />
        <input name="password" type="password" required minLength={6} placeholder="Password" />
        <button className="btn block">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      </form>
      <p className="center muted">{mode === 'login' ? 'New here?' : 'Have an account?'} <button className="link" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create account' : 'Log in'}</button></p>
      <p className="center muted"><small>Demo: accounts are stored in this browser only.</small></p>
    </div>
  )
}

export function Account() {
  const { user, logout, orders } = useStore()
  if (!user) return <Navigate to="/login" />
  return (
    <div className="container section">
      <div className="sec-h"><h1 className="page-h">Hi, {user.name} 💗</h1><button className="btn ghost small" onClick={logout}>Log out</button></div>
      <p className="muted">{user.email}</p>
      <h2>Order history</h2>
      {orders.length === 0 ? <p className="muted">No orders yet. <Link to="/collections/all">Start shopping</Link></p> : orders.map((o) => (
        <div className="order" key={o.id}><div className="row"><b>#{o.id}</b><span>{new Date(o.date).toLocaleDateString()}</span><span className="pill">{o.status}</span><b>{money(o.total)}</b></div>
          <small className="muted">{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</small></div>
      ))}
    </div>
  )
}

export function Wishlist() {
  const { wishlist } = useStore()
  const list = products.filter((p) => wishlist.includes(p.id))
  return (
    <div className="container section">
      <h1 className="page-h">Wishlist</h1>
      {list.length ? <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="muted center">Tap the ♡ on anything you love.<br /><Link to="/collections/all" className="btn small" style={{ marginTop: 12 }}>Browse products</Link></p>}
    </div>
  )
}

export function TrackOrder() {
  const { orders } = useStore()
  const [id, setId] = useState('')
  const [res, setRes] = useState(null)
  return (
    <div className="container section narrow">
      <h1 className="page-h">Track your order</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); setRes(orders.find((o) => o.id === id.trim().replace('#', '')) || 'none') }}>
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="Order number, e.g. PT1234567" required />
        <button className="btn block">Track</button>
      </form>
      {res === 'none' && <p className="center muted">We couldn't find that order on this device.</p>}
      {res && res !== 'none' && <div className="order"><b>#{res.id}</b> — <span className="pill">{res.status}</span><p className="muted">Placed {new Date(res.date).toLocaleDateString()} · {money(res.total)}</p></div>}
    </div>
  )
}
