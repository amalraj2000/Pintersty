import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, Field, IconBtn, Ico, Modal, PageHead, fdate, fmt } from '../ui.jsx'
import { STATUSES } from './Dashboard.jsx'

export default function Orders() {
  const { orders, updateOrder, deleteOrder, notify } = useAdmin()
  const [sel, setSel] = useState(null)
  const [form, setForm] = useState({})
  const open = (o) => { setSel(o); setForm({ status: o.status, courier: o.tracking?.courier || '', number: o.tracking?.number || '', note: o.tracking?.note || '' }) }
  const save = () => { updateOrder(sel.id, { status: form.status, tracking: { courier: form.courier, number: form.number, note: form.note } }); notify('Order updated'); setSel(null) }
  const name = (o) => o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email || '—' : '—'
  const rows = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date))
  return (
    <>
      <PageHead title="Orders & tracking" sub="Update an order's status and add courier tracking. Customers see it on the Track Order page." />
      <DataTable rows={rows} pageSize={8} searchText={(o) => `${o.id} ${name(o)} ${o.customer?.email || ''}`} filters={[{ key: 'status', label: 'All statuses', options: STATUSES, get: (o) => o.status }, { key: 'pay', label: 'All payments', options: ['online', 'cod'], get: (o) => o.payment }]}
        empty="No orders yet. Orders placed on the storefront (or sample orders from the dashboard) show up here." columns={[
          { key: 'id', label: 'Order', sortBy: (o) => o.id, render: (o) => <b>#{o.id}</b> },
          { key: 'date', label: 'Date', sortBy: (o) => o.date, render: (o) => fdate(o.date) },
          { key: 'c', label: 'Customer', render: (o) => <div className="cell2"><b>{name(o)}</b><small>{o.customer?.email}</small></div> },
          { key: 'items', label: 'Items', render: (o) => o.items.reduce((a, i) => a + i.qty, 0) },
          { key: 'total', label: 'Total', sortBy: (o) => o.total, render: (o) => <b>{fmt(o.total)}</b> },
          { key: 'pay', label: 'Payment', render: (o) => <Badge s={o.payment === 'cod' ? 'cod' : 'paid'}>{o.payment === 'cod' ? 'Cash on delivery' : 'Paid online'}</Badge> },
          { key: 'trk', label: 'Tracking', render: (o) => o.tracking?.number ? <div className="cell2"><b>{o.tracking.number}</b><small>{o.tracking.courier}</small></div> : <span className="muted">—</span> },
          { key: 'status', label: 'Status', render: (o) => <select className={`stsel ab-${o.status.toLowerCase()}`} value={o.status} onChange={(e) => { updateOrder(o.id, { status: e.target.value }); notify(`Order #${o.id} set to ${e.target.value}`) }}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select> },
          { key: 'act', label: 'Actions', render: (o) => <div className="acts"><IconBtn title="View / track" onClick={() => open(o)}><Ico n="view" /></IconBtn><IconBtn danger title="Delete" onClick={() => confirm(`Delete order #${o.id}?`) && deleteOrder(o.id)}><Ico n="trash" /></IconBtn></div> },
        ]} />
      {sel && (
        <Modal title={`Order #${sel.id}`} onClose={() => setSel(null)} wide>
          <div className="od">
            <div>
              <h4>Items</h4>
              <table className="tbl mini"><tbody>{sel.items.map((i) => <tr key={i.id}><td>{i.name}</td><td>× {i.qty}</td><td>{fmt(i.price * i.qty)}</td></tr>)}<tr><td colSpan="2"><b>Total {sel.discount ? `(discount ${fmt(sel.discount)})` : ''}</b></td><td><b>{fmt(sel.total)}</b></td></tr></tbody></table>
              <h4>Customer</h4>
              <p className="addr">{name(sel)}<br />{sel.customer?.email} {sel.customer?.phone && `· ${sel.customer.phone}`}<br />{[sel.customer?.address, sel.customer?.apt, sel.customer?.city, sel.customer?.state, sel.customer?.pin].filter(Boolean).join(', ') || 'No address'}</p>
            </div>
            <div className="od-form">
              <h4>Status & tracking</h4>
              <Field label="Order status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Courier"><input value={form.courier} onChange={(e) => setForm({ ...form, courier: e.target.value })} placeholder="e.g. Delhivery, India Post" /></Field>
              <Field label="Tracking number"><input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} placeholder="AWB / consignment no." /></Field>
              <Field label="Note to customer"><input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Out for delivery today" /></Field>
              <button className="abtn" onClick={save}>Save changes</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
