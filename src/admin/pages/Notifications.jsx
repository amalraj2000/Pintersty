import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { Pager, Svg } from '../ui.jsx'
import { useOrderNotices, timeAgo } from '../orderNotices.js'

const ICON = { order: 'orders', user: 'user', review: 'star', status: 'reset' }
const FILTERS = [['all', 'All'], ['order', 'Orders'], ['user', 'Customers'], ['review', 'Reviews'], ['status', 'Status changes']]

export default function Notifications() {
  const { reload } = useAdmin()
  const { list, unread, seen, markAllRead } = useOrderNotices()
  const [tab, setTab] = useState('all')
  const [page, setPage] = useState(0)
  useEffect(() => { reload() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = tab === 'all' ? list : list.filter((n) => n.type === tab)
  const pageSize = 10
  const pages = Math.max(1, Math.ceil(shown.length / pageSize))
  const current = Math.min(page, pages - 1)
  const items = shown.slice(current * pageSize, (current + 1) * pageSize)
  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Notifications</h1>
          <p>{unread.length ? `${unread.length} new since you last checked.` : 'You are all caught up.'}</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn ghost" disabled={!unread.length} onClick={markAllRead}><Svg n="check" size={15} /> Mark all as read</button>
        </div>
      </div>
      <div className="nt-tabs" role="tablist">
        {FILTERS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setPage(0) }}>{l}</button>)}
      </div>
      <div className="table-wrap nt-wrap">
        <div className="nt-list">
          {!items.length && <p className="nt-empty">Nothing here yet. New orders, new customers and order status changes will show up here.</p>}
          {items.map((n) => {
            const isNew = n.at > seen
            return (
              <Link key={n.key} to={n.to} className={`nt-item${isNew ? ' new' : ''} t-${n.type}`}>
                <span className="nt-ic"><Svg n={ICON[n.type]} size={18} /></span>
                <span className="nt-body">
                  <b>{n.title}{isNew && <em>NEW</em>}</b>
                  <small>{n.sub}</small>
                </span>
                <time>{timeAgo(n.at)}</time>
              </Link>
            )
          })}
        </div>
        {shown.length > 0 && <Pager total={shown.length} page={current} pages={pages} pageSize={pageSize} onPage={setPage} />}
      </div>
    </div>
  )
}
