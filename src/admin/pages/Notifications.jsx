import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { Pager, Svg, fmt } from '../ui.jsx'
import { useOrderNotices, timeAgo } from '../orderNotices.js'

const who = (o) => (o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email || 'Customer' : 'Customer')
const payText = (o) => (o.payment === 'cod' ? 'Cash on delivery' : o.payStatus === 'paid' ? 'Paid online' : o.payStatus === 'refunded' ? 'Refunded' : o.payStatus === 'failed' ? 'Payment failed' : 'Awaiting payment')

export default function Notifications() {
  const { reload } = useAdmin()
  const { list, unread, seen, markAllRead } = useOrderNotices()
  useEffect(() => { reload() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pageSize = 10
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages - 1)
  const items = list.slice(current * pageSize, (current + 1) * pageSize)
  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Notifications</h1>
          <p>{unread.length ? `${unread.length} new order${unread.length === 1 ? '' : 's'} since you last checked.` : 'You are all caught up.'}</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn ghost" disabled={!unread.length} onClick={markAllRead}><Svg n="check" size={15} /> Mark all as read</button>
        </div>
      </div>
      <div className="table-wrap nt-wrap">
      <div className="nt-list">
        {!items.length && <p className="nt-empty">No orders yet. New orders will show up here.</p>}
        {items.map((o) => {
          const isNew = new Date(o.date).getTime() > seen
          return (
            <Link key={o.id} to={`/admin/orders?order=${encodeURIComponent(o.id)}`} className={`nt-item${isNew ? ' new' : ''}`}>
              <span className="nt-ic"><Svg n="orders" size={18} /></span>
              <span className="nt-body">
                <b>New order #{o.id}{isNew && <em>NEW</em>}</b>
                <small>{who(o)} · {fmt(o.total)} · {payText(o)}</small>
              </span>
              <time>{timeAgo(o.date)}</time>
            </Link>
          )
        })}
      </div>
      {list.length > 0 && <Pager total={list.length} page={current} pages={pages} pageSize={pageSize} onPage={setPage} />}
      </div>
    </div>
  )
}
