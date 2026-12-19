import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { productImg } from '../../data/images.js'
import { Badge, Svg, fdate, fmt } from '../ui.jsx'

export const STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']

const RANGES = [
  ['7', '7D'],
  ['30', '30D'],
  ['90', '90D'],
  ['all', 'All'],
]

function buildSeries(orders, rangeDays) {
  const count = rangeDays === '7' ? 7 : rangeDays === '30' ? 10 : rangeDays === '90' ? 12 : 8
  const spanDays = rangeDays === '7' ? 7 : rangeDays === '30' ? 30 : rangeDays === '90' ? 90 : null
  const now = new Date()
  now.setHours(23, 59, 59, 999)

  const buckets = []
  if (spanDays) {
    const step = spanDays / count
    for (let i = 0; i < count; i++) {
      const end = new Date(now.getTime() - (count - 1 - i) * step * 864e5)
      const start = new Date(end.getTime() - step * 864e5)
      const label =
        rangeDays === '7'
          ? end.toLocaleDateString('en-IN', { weekday: 'short' })
          : end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      buckets.push({ key: i, label, start: start.getTime(), end: end.getTime(), revenue: 0, orders: 0 })
    }
    orders.forEach((o) => {
      const t = new Date(o.date).getTime()
      const b = buckets.find((x, i) => (i === 0 ? t >= x.start && t <= x.end : t > x.start && t <= x.end))
      if (!b) return
      b.orders += 1
      if (o.status !== 'Cancelled') b.revenue += Number(o.total || 0)
    })
  } else {
    // Group across last 8 active dates or fallback 8 days
    const byDay = new Map()
    orders.forEach((o) => {
      const d = new Date(o.date)
      const k = d.toISOString().slice(0, 10)
      const cur = byDay.get(k) || {
        key: k,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        ts: d.getTime(),
        revenue: 0,
        orders: 0,
      }
      cur.orders += 1
      if (o.status !== 'Cancelled') cur.revenue += Number(o.total || 0)
      byDay.set(k, cur)
    })
    const sorted = [...byDay.values()].sort((a, b) => a.ts - b.ts).slice(-8)
    if (sorted.length) return sorted
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 864e5)
      buckets.push({
        key: i,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        revenue: 0,
        orders: 0,
      })
    }
  }
  return buckets
}

export default function Dashboard() {
  const { orders, products, categories, reviews, me, can } = useAdmin()
  const [range, setRange] = useState('30')
  const [metric, setMetric] = useState('revenue') // revenue | orders
  const [statusFilter, setStatusFilter] = useState('all')
  const [hoverIdx, setHoverIdx] = useState(null)

  const canOrders = can('orders')

  const rangedOrders = useMemo(() => {
    if (range === 'all') return orders
    const end = new Date()
    end.setHours(23, 59, 59, 999)
    const start = end.getTime() - Number(range) * 864e5
    return orders.filter((o) => {
      const t = new Date(o.date).getTime()
      return t >= start && t <= end.getTime()
    })
  }, [orders, range])

  const live = useMemo(() => rangedOrders.filter((o) => o.status !== 'Cancelled'), [rangedOrders])
  const revenue = useMemo(() => live.reduce((a, o) => a + Number(o.total || 0), 0), [live])
  const avgOrder = live.length ? Math.round(revenue / live.length) : 0
  const pending = rangedOrders.filter((o) => o.status === 'Processing').length
  const activeProducts = products.filter((p) => p.status === 'active').length
  const activeCategories = categories.filter((c) => c.status === 'active').length
  const low = useMemo(() => products.filter((p) => Number(p.stock) <= 5).sort((a, b) => a.stock - b.stock), [products])
  const pendingRev = reviews.filter((r) => r.status === 'pending').length

  const byStatus = useMemo(
    () => STATUSES.map((s) => ({ status: s, count: rangedOrders.filter((o) => o.status === s).length })),
    [rangedOrders]
  )
  const maxStatus = Math.max(1, ...byStatus.map((x) => x.count))

  const catRows = useMemo(
    () =>
      categories
        .map((c) => ({ ...c, n: products.filter((p) => p.category === c.slug).length }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 6),
    [categories, products]
  )
  const maxCat = Math.max(1, catRows[0]?.n || 1)

  const series = useMemo(() => buildSeries(rangedOrders, range), [rangedOrders, range])
  const maxVal = Math.max(1, ...series.map((b) => (metric === 'revenue' ? b.revenue : b.orders)))

  const recent = useMemo(() => {
    const base = statusFilter === 'all' ? rangedOrders : rangedOrders.filter((o) => o.status === statusFilter)
    return [...base].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6)
  }, [rangedOrders, statusFilter])

  const activePoint = hoverIdx != null && series[hoverIdx] ? series[hoverIdx] : null

  const kpis = [
    { to: '/admin/orders', icon: 'rupee', label: 'Revenue', value: canOrders ? fmt(revenue) : '—', sub: !canOrders ? 'Restricted' : live.length ? `Avg order ${fmt(avgOrder)}` : 'No live orders yet' },
    { to: '/admin/orders', icon: 'bag', label: 'Orders', value: canOrders ? rangedOrders.length : '—', sub: !canOrders ? 'Restricted' : `${pending} awaiting packing` },
    { to: '/admin/products', icon: 'box', label: 'Products', value: `${activeProducts}/${products.length}`, sub: 'Active / total items' },
    { to: '/admin/categories', icon: 'grid', label: 'Categories', value: `${activeCategories}/${categories.length}`, sub: 'Visible on store' },
    { to: '/admin/reviews', icon: 'msg', label: 'Reviews', value: can('reviews') ? reviews.length : '—', sub: !can('reviews') ? 'Restricted' : `${pendingRev} pending review` },
    { to: '/admin/products', icon: 'alert', label: 'Low stock', value: low.length, sub: low.length === 1 ? '1 item at 5 or less' : '5 or fewer left', warn: low.length > 0 },
  ]

  return (
    <div className="tm-shell dash">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Welcome back, {me.name}</h1>
          <p>Track orders, revenue trends, and catalog health in real time.</p>
        </div>
        <div className="mod-head-act">
          <div className="seg-tabs" role="tablist" aria-label="Timeframe">
            {RANGES.map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={range === val}
                className={range === val ? 'active' : ''}
                onClick={() => {
                  setRange(val)
                  setHoverIdx(null)
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="dash-kpis">
        {kpis.map((k) => (
          <Link to={k.to} key={k.label} className={`dash-kpi${k.warn ? ' warn' : ''}`}>
            <div className="dash-kpi-top">
              <span className="dash-kpi-ico"><Svg n={k.icon} size={18} /></span>
              <span className="dash-kpi-go"><Svg n="arrowRight" size={14} /></span>
            </div>
            <small>{k.label}</small>
            <strong className="adm-num">{k.value}</strong>
            <span>{k.sub}</span>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <section className="panel dash-chart-card">
          <div className="dash-panel-head">
            <div>
              <h2>Performance trend</h2>
              <p>
                {activePoint
                  ? `${activePoint.label} · ${fmt(activePoint.revenue)} (${activePoint.orders} order${activePoint.orders === 1 ? '' : 's'})`
                  : `${range === 'all' ? 'Recent active dates (up to 8)' : `Last ${range} days`} · hover or tap bars for details`}
              </p>
            </div>
            <div className="seg-tabs compact" role="tablist" aria-label="Chart metric">
              <button
                type="button"
                role="tab"
                aria-selected={metric === 'revenue'}
                className={metric === 'revenue' ? 'active' : ''}
                onClick={() => setMetric('revenue')}
              >
                Revenue
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={metric === 'orders'}
                className={metric === 'orders' ? 'active' : ''}
                onClick={() => setMetric('orders')}
              >
                Orders
              </button>
            </div>
          </div>

          {!rangedOrders.length ? (
            <div className="dash-empty">
              <span className="tm-empty-ico"><Svg n="trending" size={20} /></span>
              <p>{canOrders ? 'No orders in this timeframe yet.' : 'Order analytics require Orders permission.'}</p>
            </div>
          ) : (
            <div className="dash-bars-wrap" onMouseLeave={() => setHoverIdx(null)}>
              <div className="dash-vbars" role="img" aria-label={`${metric} trend chart`}>
                {series.map((b, idx) => {
                  const val = metric === 'revenue' ? b.revenue : b.orders
                  const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 3
                  const isActive = hoverIdx === idx
                  return (
                    <button
                      key={b.key}
                      type="button"
                      className={`dash-vbar-col${isActive ? ' on' : ''}${val === 0 ? ' zero' : ''}`}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onFocus={() => setHoverIdx(idx)}
                      onClick={() => setHoverIdx(isActive ? null : idx)}
                      aria-label={`${b.label}: ${metric === 'revenue' ? fmt(b.revenue) : `${b.orders} orders`}`}
                    >
                      <span className="dash-vbar-val adm-num">
                        {isActive ? (metric === 'revenue' ? fmt(b.revenue) : b.orders) : ''}
                      </span>
                      <span className="dash-vbar-track">
                        <i style={{ height: `${pct}%` }} />
                      </span>
                      <small>{b.label}</small>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        <section className="panel dash-status-card">
          <div className="dash-panel-head">
            <div>
              <h2>Orders by status</h2>
              <p>Click any status to filter recent orders below.</p>
            </div>
            {statusFilter !== 'all' && (
              <button type="button" className="dash-link-btn" onClick={() => setStatusFilter('all')}>
                Reset
              </button>
            )}
          </div>
          <div className="dash-hbars">
            {byStatus.map(({ status, count }) => {
              const active = statusFilter === status
              return (
                <button
                  key={status}
                  type="button"
                  className={`dash-hbar-row${active ? ' on' : ''}`}
                  onClick={() => setStatusFilter(active ? 'all' : status)}
                >
                  <span className="dash-hbar-lbl">{status}</span>
                  <span className="dash-hbar-track">
                    <i className={`b-${status.toLowerCase()}`} style={{ width: `${(count / maxStatus) * 100}%` }} />
                  </span>
                  <b className="adm-num">{count}</b>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <div className="dash-bottom">
        <section className="panel dash-table-panel">
          <div className="dash-panel-head">
            <div>
              <h2>
                Recent orders
                {statusFilter !== 'all' && <span className="dash-filter-tag"> · {statusFilter}</span>}
              </h2>
              <p>{recent.length} shown in selected range</p>
            </div>
            <Link to="/admin/orders" className="abtn ghost sm">
              View all <Svg n="arrowRight" size={13} />
            </Link>
          </div>
          {!recent.length ? (
            <div className="dash-empty">
              <p>{statusFilter === 'all' ? 'No orders yet. Orders placed on the storefront appear here.' : `No ${statusFilter.toLowerCase()} orders in this timeframe.`}</p>
              {statusFilter !== 'all' && (
                <button type="button" className="abtn ghost sm" onClick={() => setStatusFilter('all')}>
                  Show all statuses
                </button>
              )}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="dash-tbl">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td><Link to="/admin/orders" className="dash-ord-link adm-num">#{o.id}</Link></td>
                      <td className="adm-num">{fdate(o.date)}</td>
                      <td>{o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email : '—'}</td>
                      <td className="adm-num" style={{ fontWeight: 600 }}>{fmt(o.total)}</td>
                      <td><Badge s={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="dash-side-stack">
          <section className="panel">
            <div className="dash-panel-head">
              <div>
                <h2>Catalog mix</h2>
                <p>Products per category</p>
              </div>
              <Link to="/admin/categories" className="dash-link-btn">Manage</Link>
            </div>
            <div className="dash-hbars compact">
              {catRows.map((c) => (
                <Link to="/admin/products" key={c.slug} className="dash-hbar-row">
                  <span className="dash-hbar-lbl">{c.name}</span>
                  <span className="dash-hbar-track">
                    <i className="b-cat" style={{ width: `${(c.n / maxCat) * 100}%` }} />
                  </span>
                  <b className="adm-num">{c.n}</b>
                </Link>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="dash-panel-head">
              <div>
                <h2>Low stock alert</h2>
                <p>{low.length ? `${low.length} item${low.length === 1 ? '' : 's'} need restocking` : 'All stock levels look healthy'}</p>
              </div>
              <Link to="/admin/products" className="dash-link-btn">Open catalog</Link>
            </div>
            {!low.length ? (
              <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>Every product currently has more than 5 units in stock.</p>
            ) : (
              <div className="dash-low-list">
                {low.slice(0, 5).map((p) => (
                  <Link to="/admin/products" key={p.id} className="dash-low-item">
                    <img src={p.image || p.images?.[0] || productImg(p)} alt={p.name} loading="lazy" />
                    <div className="cell2">
                      <b>{p.name}</b>
                      <small>{categories.find((c) => c.slug === p.category)?.name || 'Uncategorized'}</small>
                    </div>
                    <Badge s={p.stock <= 0 ? 'out' : 'low'}>
                      {p.stock <= 0 ? 'Sold out' : `${p.stock} left`}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
