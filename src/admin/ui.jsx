import { useMemo, useState } from 'react'

const P = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  orders: <><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" /><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9" /></>,
  products: <><path d="M3.5 12.5V4.5h8l9 9-8 8-9-9Z" /><circle cx="8" cy="9" r="1.3" /></>,
  categories: <><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.5h8.4A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-12Z" /></>,
  reviews: <path d="m12 3.5 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.4l-5.4 3 1-6.1-4.4-4.3 6.1-.9L12 3.5Z" />,
  admins: <><circle cx="9" cy="8.5" r="3.3" /><path d="M2.8 19.5c.5-3.3 3-5 6.2-5s5.7 1.7 6.2 5" /><path d="M16 5.5a3.3 3.3 0 0 1 0 6M18.5 14.8c1.6.7 2.4 2 2.7 4.7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 14a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" /></>,
  profile: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" /></>,
  revenue: <><path d="M6 4h12M6 9h12M9 4c4.5 0 6 2 6 5s-2 5-6 5h-1l7 6" /></>,
  alert: <><path d="M12 3.5 2.5 20h19L12 3.5Z" /><path d="M12 10v4.5M12 17.5v.01" /></>,
  view: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>,
  trash: <><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  ban: <><circle cx="12" cy="12" r="8.5" /><path d="m6 6 12 12" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  external: <path d="M8 16 16 8M9 8h7v7" />,
  lock: <><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
}
export const Ico = ({ n, size = 18 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
export const Thumb = ({ p }) => p.image ? <img className="thumb" src={p.image} alt="" /> : <span className="thumb ph">{p.name.slice(0, 2).toUpperCase()}</span>

export const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const fdate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function Badge({ s, children }) {
  const k = String(s).toLowerCase()
  return <span className={`ab ab-${k.replace(/\s+/g, '-')}`}>{children ?? s}</span>
}

export function PageHead({ title, sub, children }) {
  return <div className="ph"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="ph-act">{children}</div></div>
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="am-back" onMouseDown={onClose}>
      <div className={`am ${wide ? 'wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="am-h"><h3>{title}</h3><button onClick={onClose} aria-label="Close"><Ico n="close" size={16} /></button></div>
        <div className="am-b">{children}</div>
      </div>
    </div>
  )
}

export const Field = ({ label, hint, children, span }) => <label className={`af ${span ? 'span' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>

export function Switch({ on, onChange, label }) {
  return <button type="button" className={`sw ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} aria-label={label}><i /></button>
}

export function DataTable({ columns, rows, searchText, filters = [], pageSize = 8, empty = 'Nothing here yet.', rowKey = 'id' }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [fv, setFv] = useState({})
  const [sort, setSort] = useState(null)
  const filtered = useMemo(() => {
    let r = rows
    if (q && searchText) r = r.filter((x) => searchText(x).toLowerCase().includes(q.toLowerCase()))
    filters.forEach((f) => { if (fv[f.key]) r = r.filter((x) => String(f.get(x)) === fv[f.key]) })
    if (sort) { const c = columns.find((c) => c.key === sort.key); r = [...r].sort((a, b) => { const x = c.sortBy(a), y = c.sortBy(b); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir }) }
    return r
  }, [rows, q, fv, sort])
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const cur = Math.min(page, pages)
  const view = filtered.slice((cur - 1) * pageSize, cur * pageSize)
  return (
    <div className="card tcard">
      <div className="tools">
        {searchText && <input className="tsearch" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />}
        {filters.map((f) => (
          <select key={f.key} value={fv[f.key] || ''} onChange={(e) => { setFv({ ...fv, [f.key]: e.target.value }); setPage(1) }}>
            <option value="">{f.label}</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        <span className="tcount">{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
      </div>
      <div className="twrap">
        <table className="tbl">
          <thead><tr>{columns.map((c) => <th key={c.key} className={c.sortBy ? 'sortable' : ''} onClick={() => c.sortBy && setSort(sort?.key === c.key ? { key: c.key, dir: -sort.dir } : { key: c.key, dir: 1 })}>{c.label}{sort?.key === c.key ? (sort.dir > 0 ? ' \u2191' : ' \u2193') : ''}</th>)}</tr></thead>
          <tbody>
            {view.map((r) => <tr key={r[rowKey]}>{columns.map((c) => <td key={c.key} data-label={c.label} className={c.cls}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}
            {!view.length && <tr><td colSpan={columns.length} className="tempty">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <button disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Previous</button>
          <span>Page {cur} of {pages}</span>
          <button disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}

export const IconBtn = ({ children, onClick, title, danger }) => <button className={`ib ${danger ? 'danger' : ''}`} onClick={onClick} title={title} aria-label={title}>{children}</button>
