import { useMemo, useState } from 'react'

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
        <div className="am-h"><h3>{title}</h3><button onClick={onClose} aria-label="Close">✕</button></div>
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
          <thead><tr>{columns.map((c) => <th key={c.key} className={c.sortBy ? 'sortable' : ''} onClick={() => c.sortBy && setSort(sort?.key === c.key ? { key: c.key, dir: -sort.dir } : { key: c.key, dir: 1 })}>{c.label}{sort?.key === c.key ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead>
          <tbody>
            {view.map((r) => <tr key={r[rowKey]}>{columns.map((c) => <td key={c.key} data-label={c.label} className={c.cls}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}
            {!view.length && <tr><td colSpan={columns.length} className="tempty">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <button disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹ Prev</button>
          <span>Page {cur} of {pages}</span>
          <button disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next ›</button>
        </div>
      )}
    </div>
  )
}

export const IconBtn = ({ children, onClick, title, danger }) => <button className={`ib ${danger ? 'danger' : ''}`} onClick={onClick} title={title} aria-label={title}>{children}</button>
