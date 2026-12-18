import { useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AdminProvider, useAdmin } from './adminStore.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Orders from './pages/Orders.jsx'
import Categories from './pages/Categories.jsx'
import Products from './pages/Products.jsx'
import Reviews from './pages/Reviews.jsx'
import Admins from './pages/Admins.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import { Ico } from './ui.jsx'
import { PageLoader } from '../components/Skeleton.jsx'
import './admin.css'

const NAV = [
  ['/admin', 'dashboard', 'Dashboard', null, true],
  ['/admin/orders', 'orders', 'Orders & Tracking', 'orders'],
  ['/admin/products', 'products', 'Products', 'products'],
  ['/admin/categories', 'categories', 'Categories', 'categories'],
  ['/admin/reviews', 'reviews', 'Reviews', 'reviews'],
  ['/admin/admins', 'admins', 'Admins', 'super'],
  ['/admin/settings', 'settings', 'Site Settings', 'settings'],
  ['/admin/profile', 'profile', 'My Profile'],
]

function Guard({ perm, children }) {
  const { can, me } = useAdmin()
  if (perm === 'super' ? me.role !== 'super' : perm && !can(perm)) return <div className="card nope"><span className="lk"><Ico n="lock" size={34} /></span><h2>No access</h2><p>You don't have permission to view this page.</p></div>
  return children
}

function Shell() {
  const { me, can, logout, toasts, dismiss, status, reload } = useAdmin()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  if (status === 'loading') return <PageLoader full />
  if (status === 'error') return <div className="adm-load">Couldn't reach the database.<button className="abtn" onClick={reload}>Try again</button></div>
  if (!me) return <Login />
  const items = NAV.filter(([, , , p]) => !p || (p === 'super' ? me.role === 'super' : can(p)))
  return (
    <div className="adm">
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="side-logo"><span>PINTERSTEY</span><small>Admin</small></div>
        <nav>{items.map(([to, ic, label, , end]) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><i><Ico n={ic} size={19} /></i>{label}</NavLink>)}</nav>
        <a className="view-site" href="/" target="_blank" rel="noreferrer">View storefront</a>
      </aside>
      {open && <div className="side-back" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="top">
          <button className="burger2" onClick={() => setOpen(true)} aria-label="Menu"><Ico n="menu" size={20} /></button>
          <div className="crumb">{NAV.find(([to, , , , end]) => end ? pathname === to : pathname.startsWith(to))?.[2] || 'Admin'}</div>
          <div className="who"><span className="av">{me.name[0]}</span><div><b>{me.name}</b><small>{me.role === 'super' ? 'Super admin' : 'Sub admin'}</small></div><button onClick={logout}>Log out</button></div>
        </header>
        <div className="content">
          <Routes>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/orders" element={<Guard perm="orders"><Orders /></Guard>} />
            <Route path="/admin/products" element={<Guard perm="products"><Products /></Guard>} />
            <Route path="/admin/categories" element={<Guard perm="categories"><Categories /></Guard>} />
            <Route path="/admin/reviews" element={<Guard perm="reviews"><Reviews /></Guard>} />
            <Route path="/admin/admins" element={<Guard perm="super"><Admins /></Guard>} />
            <Route path="/admin/settings" element={<Guard perm="settings"><Settings /></Guard>} />
            <Route path="/admin/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/admin" />} />
          </Routes>
        </div>
      </div>
      <div className="atoasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`atoast ${t.type}`} role="status"><span className="ti"><Ico n={t.type === 'error' ? 'close' : 'check'} size={15} /></span><p>{t.msg}</p><button onClick={() => dismiss(t.id)} aria-label="Close"><Ico n="close" size={14} /></button><i /></div>)}</div>
    </div>
  )
}

export default function AdminApp() { return <AdminProvider><Shell /></AdminProvider> }
