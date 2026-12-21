import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { productImg } from '../../data/images.js'
import { Badge, Stats, Svg, fdate, fmt } from '../ui.jsx'

export const STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
// 'Pending' (online order waiting for payment) is set by the system, never picked by hand

const RANGES = [
  ['7', '7D'],
  ['30', '30D'],
  ['90', '90D'],
  ['all', 'All'],
]

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  return now
}

export default function Dashboard() {
  const { orders, products, categories, reviews, customers, me, can } = useAdmin()
  const [range, setRange] = useState('30')
  const now = useNow()
  const hr = now.getHours()
  const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'
  const canOrders = can('orders')

  const inRange = useMemo(() => {
    if (range === 'all') return orders
    const end = Date.now()
    const start = end - Number(range) * 864e5
    return orders.filter((o) => { const t = new Date(o.date).getTime(); return t >= start && t <= end })
  }, [orders, range])

  const live = useMemo(() => inRange.filter((o) => o.status !== 'Cancelled'), [inRange])
  const revenue = useMemo(() => live.reduce((a, o) => a + Number(o.total || 0), 0), [live])
  const count = (st) => inRange.filter((o) => o.status === st).length
  const activeProducts = products.filter((p) => p.status === 'active').length
  const low = useMemo(() => products.filter((p) => Number(p.stock) <= 5).sort((a, b) => a.stock - b.stock), [products])
  const pendingRev = reviews.filter((r) => r.status === 'pending').length
  const recent = useMemo(() => [...inRange].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5), [inRange])
  const dash = '—'

  const tiles = [
    { to: '/admin/orders', label: 'Orders', value: canOrders ? inRange.length : dash },
    { to: '/admin/orders', label: 'Revenue', value: canOrders ? fmt(revenue) : dash },
    { to: '/admin/orders', label: 'To pack', value: canOrders ? count('Processing') : dash, hot: canOrders && count('Processing') > 0 },
    { to: '/admin/orders', label: 'Shipped', value: canOrders ? count('Shipped') : dash },
    { to: '/admin/orders', label: 'Delivered', value: canOrders ? count('Delivered') : dash },
    { to: '/admin/orders', label: 'Customers', value: canOrders ? customers.length : dash },
    { to: '/admin/products', label: 'Products', value: `${activeProducts}/${products.length}` },
    { to: '/admin/categories', label: 'Categories', value: categories.length },
    { to: '/admin/reviews', label: 'New reviews', value: can('reviews') ? pendingRev : dash, hot: can('reviews') && pendingRev > 0 },
    { to: '/admin/products', label: 'Low stock', value: low.length, hot: low.length > 0 },
  ]

  return (
    <div className="tm-shell dash dash-min">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Hi, {String(me.name || '').trim() || 'there'}</h1>
          <p className="dash-greet">{greeting}! Here’s your store at a glance.</p>
          <p className="dash-clock"><Svg n="clock" size={14} /> {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · <b>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</b></p>
        </div>
        <div className="mod-head-act">
          <div className="seg-tabs" role="tablist" aria-label="Timeframe">
            {RANGES.map(([val, lbl]) => (
              <button key={val} type="button" role="tab" aria-selected={range === val} className={range === val ? 'active' : ''} onClick={() => setRange(val)}>{lbl}</button>
            ))}
          </div>
        </div>
      </div>

      <Stats label="Store summary" items={tiles} />

      <div className="dm-cols">
        <section className="dm-box">
          <div className="dm-box-h"><h2>Recent orders</h2><Link to="/admin/orders">View all</Link></div>
          {!recent.length ? (
            <p className="dm-empty">No orders in this period.</p>
          ) : (
            <ul className="dm-list">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link to="/admin/orders">
                    <span className="dm-main"><b className="adm-num">#{o.id}</b><small>{fdate(o.date)}</small></span>
                    <span className="adm-num dm-amt">{fmt(o.total)}</span>
                    <Badge s={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dm-box">
          <div className="dm-box-h"><h2>Low stock</h2><Link to="/admin/products">Open catalog</Link></div>
          {!low.length ? (
            <p className="dm-empty">All stock levels look healthy.</p>
          ) : (
            <ul className="dm-list">
              {low.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link to="/admin/products">
                    <img src={p.image || p.images?.[0] || productImg(p)} alt="" loading="lazy" />
                    <span className="dm-main"><b>{p.name}</b></span>
                    <Badge s={p.stock <= 0 ? 'out' : 'low'}>{p.stock <= 0 ? 'Sold out' : `${p.stock} left`}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
