import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { productImg } from '../data/images.js'

export const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const fdate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export function Ico({ n, size = 18 }) {
  const symbols = { dashboard: '▦', orders: '▤', products: '◇', categories: '▧', reviews: '☆', admins: '♙', settings: '⚙', profile: '♙', menu: '☰', lock: '▣', close: '×', check: '✓', edit: '✎', trash: '⌫', view: '⌕', ban: '⊘', revenue: '₹' }
  return <span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: size, height: size, fontSize: size * 0.9, lineHeight: 1 }}>{symbols[n] || '•'}</span>
}

export function PageHead({ title, sub, children }) {
  return <div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="page-head-actions">{children}</div>}</div>
}

export function Badge({ s, children }) {
  return <span className={`badge ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{children || s}</span>
}

export function Field({ label, hint, span, children }) {
  return <label className={`af${span ? ' span' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function Switch({ on, onChange, label = 'Toggle' }) {
  return <button type="button" role="switch" aria-checked={!!on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button>
}

export function IconBtn({ children, title, danger, ...props }) {
  return <button type="button" className={`icon-btn${danger ? ' danger' : ''}`} title={title} aria-label={title} {...props}>{children}</button>
}

export function Thumb({ p }) {
  return <ImageThumb src={p.image || productImg(p)} alt={p.name} />
}

export function ImageThumb({ src, alt = 'Image preview' }) {
  const [open, setOpen] = useState(false)
  if (!src) return <span className="thumb-placeholder" aria-label="No image">—</span>
  return <><button type="button" className="thumb-button" onClick={() => setOpen(true)} aria-label={`Preview ${alt}`}><img className="thumb" src={src} alt={alt} loading="lazy" /></button>{open && <div className="lightbox" role="presentation" onClick={() => setOpen(false)}><button type="button" aria-label="Close image preview" onClick={() => setOpen(false)}>×</button><img src={src} alt={alt} onClick={(e) => e.stopPropagation()} /></div>}</>
}

export function Modal({ title, onClose, wide, children }) {
  return <div className="modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><section className={`modal-box${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><header className="modal-head"><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button></header>{children}</section></div>
}

export function ConfirmModal({ title = 'Confirm deletion', message, onCancel, onConfirm, busy = false }) {
  return <Modal title={title} onClose={onCancel}><div className="confirm-body"><p>{message}</p><div className="aform-act"><button type="button" className="abtn ghost" disabled={busy} onClick={onCancel}>Cancel</button><button type="button" className="abtn danger-btn" disabled={busy} onClick={onConfirm}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Deleting…</> : 'Delete'}</button></div></div></Modal>
}

export function DataTable({ rows = [], columns = [], pageSize = 10, searchText, filters = [], empty = 'No records found.' }) {
  const [query, setQuery] = useState('')
  const [filterValues, setFilterValues] = useState({})
  const [page, setPage] = useState(0)
  const visible = useMemo(() => rows.filter((row) => (!query || (searchText ? searchText(row) : Object.values(row).join(' ')).toLowerCase().includes(query.toLowerCase())) && filters.every((f) => !filterValues[f.key] || String(f.get(row)) === filterValues[f.key])), [rows, query, filterValues, filters, searchText])
  const pages = Math.max(1, Math.ceil(visible.length / pageSize))
  const current = Math.min(page, pages - 1)
  return <div className="table-wrap">
    {(searchText || filters.length > 0) && <div className="table-tools">{searchText && <input aria-label="Search" placeholder="Search…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} />}{filters.map((f) => <select key={f.key} aria-label={f.label} value={filterValues[f.key] || ''} onChange={(e) => { setFilterValues({ ...filterValues, [f.key]: e.target.value }); setPage(0) }}><option value="">{f.label}</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>)}</div>}
    <div className="table-scroll"><table><thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{visible.slice(current * pageSize, (current + 1) * pageSize).map((row, i) => <tr key={row.id ?? row.slug ?? i}>{columns.map((c) => <td key={c.key}>{c.render ? c.render(row) : c.key === 'name' && row.handle ? <Link to={`/products/${row.handle}`}>{row[c.key]}</Link> : row[c.key] ?? '—'}</td>)}</tr>)}</tbody></table></div>
    {!visible.length ? <p className="table-empty">{empty}</p> : <div className="table-paging"><span>{visible.length} records</span><button type="button" className="abtn small" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current + 1} of {pages}</span><button type="button" className="abtn small" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Next</button></div>}
  </div>
}
