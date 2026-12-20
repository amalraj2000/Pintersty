import { useEffect, useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { ConfirmModal, DataTable, IconBtn, Svg, Stats } from '../ui.jsx'

const fmt = (d) => { const t = new Date(d); return isNaN(t) ? d : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
const DAY = 864e5

export default function Subscribers() {
  const { notify } = useAdmin()
  const [rows, setRows] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api('/api/admin/subscribers', { admin: true }).then((r) => setRows(r.subscribers || [])).catch((e) => { setRows([]); notify(e.message, 'error') })
  useEffect(() => { load() }, [])

  const stats = useMemo(() => {
    const l = rows || []
    const now = Date.now()
    const ms = new Date(); ms.setDate(1); ms.setHours(0, 0, 0, 0)
    return {
      total: l.length,
      week: l.filter((r) => now - new Date(r.date) < 7 * DAY).length,
      month: l.filter((r) => new Date(r.date) >= ms).length,
    }
  }, [rows])

  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); notify(msg) } catch { notify('Could not copy. Select and copy manually.', 'error') }
  }
  const csv = () => {
    const body = ['email,subscribed_on,source', ...rows.map((r) => `${r.email},${String(r.date).slice(0, 10)},${r.source}`)].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' }))
    a.download = `sweet-drops-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }
  const del = async () => {
    setBusy(true)
    try { await api(`/api/admin/subscribers/${encodeURIComponent(deleting.email)}`, { method: 'DELETE', admin: true }); setRows((l) => l.filter((r) => r.email !== deleting.email)); notify('Subscriber removed'); setDeleting(null) }
    catch (e) { notify(e.message, 'error') }
    setBusy(false)
  }

  const list = rows || []
  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Sweet drops</h1>
          <p>Everyone who joined “Sweet drops in your inbox” from the storefront footer.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn ghost big" disabled={!list.length} onClick={() => copy(list.map((r) => r.email).join(', '), `Copied ${list.length} email${list.length === 1 ? '' : 's'}`)}><Svg n="copy" size={15} /> Copy all</button>
          <button type="button" className="abtn big" disabled={!list.length} onClick={csv}><Svg n="download" size={15} /> Download CSV</button>
        </div>
      </div>

      <Stats label="Subscriber summary" items={[
        { label: 'Total subscribers', value: stats.total, sub: 'On the list' },
        { label: 'This month', value: stats.month, sub: 'New sign-ups' },
        { label: 'Last 7 days', value: stats.week, sub: 'Recent sign-ups' },
      ]} />

      <DataTable
        rows={list}
        pageSize={15}
        rowKey="email"
        searchText={(r) => r.email}
        empty={rows === null ? 'Loading…' : 'No subscribers yet. Sign-ups from the footer will appear here.'}
        columns={[
          { key: 'email', label: 'Email', render: (r) => <div className="cell2"><b>{r.email}</b></div> },
          { key: 'date', label: 'Joined', render: (r) => <span>{fmt(r.date)}</span> },
          { key: 'source', label: 'From', render: (r) => <span className="chips2"><span>{r.source}</span></span> },
          { key: 'act', label: 'Actions', render: (r) => (
            <div className="acts">
              <IconBtn title={`Copy ${r.email}`} onClick={() => copy(r.email, 'Email copied')}><Svg n="copy" size={15} /></IconBtn>
              <IconBtn danger title={`Remove ${r.email}`} onClick={() => setDeleting(r)}><Svg n="trash" size={15} /></IconBtn>
            </div>
          ) },
        ]}
      />

      {deleting && <ConfirmModal title="Remove subscriber" confirmLabel="Remove" message={`Remove ${deleting.email} from the list? They won't get future drops.`} busy={busy} onCancel={() => setDeleting(null)} onConfirm={del} />}
    </div>
  )
}
