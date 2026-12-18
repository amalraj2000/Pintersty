import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, Ico, PageHead, fmt, fdate } from '../ui.jsx'

export const STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
const names = ['Aarya S', 'Meera K', 'Nisha P', 'Riya D', 'Kavya M', 'Sana F', 'Anu T', 'Divya R']

export default function Dashboard() {
  const { orders, importOrders, products, categories, reviews, me } = useAdmin()
  const live = orders.filter((o) => o.status !== 'Cancelled')
  const revenue = live.reduce((a, o) => a + o.total, 0)
  const pending = orders.filter((o) => o.status === 'Processing').length
  const low = products.filter((p) => p.stock <= 5)
  const pendingRev = reviews.filter((r) => r.status === 'pending').length
  const byStatus = STATUSES.map((s) => [s, orders.filter((o) => o.status === s).length])
  const max = Math.max(1, ...byStatus.map((x) => x[1]))
  const catRows = categories.map((c) => ({ ...c, n: products.filter((p) => p.category === c.slug).length })).sort((a, b) => b.n - a.n).slice(0, 6)
  const seed = () => {
    const ps = products.filter((p) => p.status === 'active')
    importOrders(names.map((n, i) => {
      const items = [ps[(i * 5) % ps.length], ps[(i * 5 + 3) % ps.length]].map((p) => ({ id: p.id, name: p.name, qty: 1 + (i % 2), price: p.price }))
      return { id: 'PT' + (9100000 + i * 137), date: new Date(Date.now() - i * 864e5 * 1.3).toISOString(), items, total: items.reduce((a, x) => a + x.price * x.qty, 0) + 60, status: STATUSES[[0, 1, 2, 3, 3, 4, 2, 0][i]], payment: i % 3 ? 'online' : 'cod', customer: { first: n.split(' ')[0], last: n.split(' ')[1], email: n.split(' ')[0].toLowerCase() + '@example.com', phone: '98765432' + (10 + i), address: `${10 + i} Rose Street`, city: 'Kochi', state: 'Kerala', pin: '6820' + (10 + i) } }
    }))
  }
  const cards = [
    ['revenue', 'Revenue', fmt(revenue), `${live.length} paid / active orders`],
    ['orders', 'Total orders', orders.length, `${pending} waiting to be packed`],
    ['products', 'Products', `${products.filter((p) => p.status === 'active').length}/${products.length}`, 'active / total'],
    ['categories', 'Categories', `${categories.filter((c) => c.status === 'active').length}/${categories.length}`, 'active / total'],
    ['reviews', 'Reviews', reviews.length, `${pendingRev} awaiting approval`],
    ['alert', 'Low stock', low.length, 'items with 5 or fewer left'],
  ]
  const recent = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6)
  return (
    <>
      <PageHead title={`Welcome back, ${me.name}`} sub="Overview of your store.">
        {!orders.length && <button className="abtn" onClick={seed}>Add sample orders</button>}
      </PageHead>
      <div className="cards">{cards.map(([e, l, v, s]) => <div className="card stat" key={l}><span className="se"><Ico n={e} size={22} /></span><div><small>{l}</small><b>{v}</b><em>{s}</em></div></div>)}</div>
      <div className="two-col">
        <div className="card"><h3>Orders by status</h3>
          <div className="bars">{byStatus.map(([s, n]) => <div key={s}><span>{s}</span><div className="abar"><i className={`b-${s.toLowerCase()}`} style={{ width: `${(n / max) * 100}%` }} /></div><b>{n}</b></div>)}</div>
        </div>
        <div className="card"><h3>Products per category</h3>
          <div className="bars">{catRows.map((c) => <div key={c.slug}><span>{c.name}</span><div className="abar"><i className="b-cat" style={{ width: `${(c.n / Math.max(1, catRows[0].n)) * 100}%` }} /></div><b>{c.n}</b></div>)}</div>
        </div>
      </div>
      <h3 className="sub-h">Recent orders <Link to="/admin/orders">View all</Link></h3>
      <DataTable rows={recent} pageSize={6} empty="No orders yet. Orders placed on the storefront appear here." columns={[
        { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
        { key: 'date', label: 'Date', render: (o) => fdate(o.date) },
        { key: 'c', label: 'Customer', render: (o) => o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email : '—' },
        { key: 'total', label: 'Total', render: (o) => fmt(o.total) },
        { key: 'status', label: 'Status', render: (o) => <Badge s={o.status} /> },
      ]} />
      {low.length > 0 && <>
        <h3 className="sub-h">Low stock alert</h3>
        <DataTable rows={low} pageSize={5} columns={[
          { key: 'name', label: 'Product', render: (p) => <b>{p.name}</b> },
          { key: 'cat', label: 'Category', render: (p) => categories.find((c) => c.slug === p.category)?.name },
          { key: 'stock', label: 'Stock', render: (p) => <Badge s={p.stock <= 0 ? 'out' : 'low'}>{p.stock <= 0 ? 'Out of stock' : `${p.stock} left`}</Badge> },
        ]} />
      </>}
    </>
  )
}
