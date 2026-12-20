import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, IconBtn, Svg, Switch, Stats } from '../ui.jsx'

const addrLine = (a) => [a.address, a.city, a.pincode].filter(Boolean).join(', ')
const fmt = (d) => { const t = new Date(d); return isNaN(t) ? '—' : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
const DAY = 864e5

export default function Customers() {
  const { orders, notify } = useAdmin()
  const [customers, setCustomers] = useState(null)
  useEffect(() => { api('/api/admin/customers', { admin: true }).then((r) => setCustomers(r.customers || [])).catch((e) => { setCustomers([]); notify(e.message, 'error') }) }, [])

  // orders and spend per customer (matched by customer id, or by e-mail for older orders); cancelled orders don't count as spend
  const rows = useMemo(() => {
    const byId = new Map(), byMail = new Map()
    for (const o of orders) {
      const k = o.customer?.customerId, e = String(o.customer?.email || '').toLowerCase()
      const slot = (m, key) => { if (!key) return null; if (!m.has(key)) m.set(key, { n: 0, spent: 0, last: 0 }); return m.get(key) }
      for (const s of [slot(byId, k), !k ? slot(byMail, e) : null]) {
        if (!s) continue
        s.n++; if (String(o.status).toLowerCase() !== 'cancelled') s.spent += Number(o.total || 0)
        s.last = Math.max(s.last, new Date(o.date).getTime() || 0)
      }
    }
    return [...(customers || [])]
      .sort((a, b) => b.id - a.id)
      .map((c) => ({ ...c, ...(byId.get(c.id) || byMail.get(String(c.email).toLowerCase()) || { n: 0, spent: 0, last: 0 }) }))
  }, [customers, orders])

  const stats = useMemo(() => {
    const now = Date.now(); const ms = new Date(); ms.setDate(1); ms.setHours(0, 0, 0, 0)
    return {
      total: rows.length,
      month: rows.filter((c) => new Date(c.created) >= ms).length,
      week: rows.filter((c) => now - new Date(c.created) < 7 * DAY).length,
      buyers: rows.filter((c) => c.n > 0).length,
    }
  }, [rows])

  const [busyId, setBusyId] = useState(null)
  const toggle = async (c) => {
    const next = c.status === 'active' ? 'inactive' : 'active'
    setBusyId(c.id)
    try {
      await api(`/api/admin/customers/${c.id}/status`, { method: 'PUT', body: { status: next }, admin: true })
      setCustomers((l) => l.map((x) => (x.id === c.id ? { ...x, status: next } : x)))
      notify(next === 'active' ? `${c.name || c.email} can log in again` : `${c.name || c.email} is inactive and can no longer log in`, 'success')
    } catch (e) { notify(e.message, 'error') }
    setBusyId(null)
  }
  const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); notify(msg) } catch { notify('Could not copy. Select and copy manually.', 'error') } }
  const csv = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const body = ['name,email,phone,address,joined,orders,spent', ...rows.map((c) => [c.name, c.email, [...new Set([c.phone, ...(c.addresses || []).map((a) => a.phone)].filter(Boolean))].join(' / '), (c.addresses || []).map(addrLine).join(' | '), String(c.created).slice(0, 10), c.n, c.spent].map(q).join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' }))
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Customers</h1>
          <p>Everyone who created an account on the storefront, newest first.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" disabled={!rows.length} onClick={csv}><Svg n="download" size={15} /> Download CSV</button>
        </div>
      </div>

      <Stats label="Customer summary" items={[
        { label: 'Total customers', value: stats.total, sub: 'Registered accounts' },
        { label: 'This month', value: stats.month, sub: 'New sign-ups' },
        { label: 'Last 7 days', value: stats.week, sub: 'Recent sign-ups' },
        { label: 'Have ordered', value: stats.buyers, sub: 'At least one order' },
      ]} />

      <DataTable
        rows={rows}
        pageSize={15}
        rowKey="id"
        searchText={(c) => `${c.name} ${c.email} ${c.phone} ${(c.addresses || []).map((a) => `${a.phone} ${addrLine(a)}`).join(' ')}`}
        filters={[{ key: 'status', label: 'All statuses', get: (c) => c.status, options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] }]}
        empty={customers === null ? 'Loading…' : "No customers yet. Accounts created on the storefront will appear here."}
        columns={[
          { key: 'name', label: 'Customer', render: (c) => <div className="cell2"><b>{c.name || '—'}</b><small>{c.email}</small></div> },
          { key: 'phone', label: 'Phone', render: (c) => { const ph = [...new Set([c.phone, ...(c.addresses || []).map((a) => a.phone)].filter(Boolean))]; return ph.length ? <div className="cell2">{ph.map((x) => <span key={x}>{x}</span>)}</div> : <span>—</span> } },
          { key: 'addr', label: 'Address', render: (c) => (c.addresses || []).length ? <div className="cell2">{c.addresses.slice(0, 2).map((a, i) => <span key={i} style={{ maxWidth: 280, whiteSpace: 'normal' }}>{a.isDefault && c.addresses.length > 1 ? <b>Default: </b> : null}{addrLine(a)}</span>)}{c.addresses.length > 2 && <small>+{c.addresses.length - 2} more</small>}</div> : <span>—</span> },
          { key: 'created', label: 'Joined', render: (c) => <span>{fmt(c.created)}</span> },
          { key: 'n', label: 'Orders', render: (c) => <span>{c.n}</span> },
          { key: 'spent', label: 'Spent', render: (c) => <span>₹{c.spent.toLocaleString('en-IN')}</span> },
          { key: 'status', label: 'Status', render: (c) => <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Switch on={c.status === 'active'} disabled={busyId === c.id} onChange={() => toggle(c)} label={`Toggle ${c.name || c.email} active`} /><Badge s={c.status === 'active' ? 'active' : 'inactive'}>{c.status === 'active' ? 'Active' : 'Inactive'}</Badge></div> },
          { key: 'act', label: 'Actions', render: (c) => (
            <div className="acts">
              <IconBtn title={`Copy ${c.email}`} onClick={() => copy(c.email, 'Email copied')}><Svg n="copy" size={15} /></IconBtn>
            </div>
          ) },
        ]}
      />
    </div>
  )
}
