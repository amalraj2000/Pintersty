import { useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { AdmSelect, Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, fdate, fmt } from '../ui.jsx'
import { STATUSES } from './Dashboard.jsx'

function escapeCsv(val) {
  const s = String(val ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function Orders() {
  const { orders, settings, updateOrder, deleteOrder, notify } = useAdmin()
  const [sel, setSel] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [delBusy, setDelBusy] = useState(false)

  const name = (o) =>
    o.customer ? `${o.customer.first || ''} ${o.customer.last || ''}`.trim() || o.customer.email || '—' : '—'

  const rows = useMemo(
    () => [...orders].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [orders]
  )

  const stats = useMemo(() => {
    const total = orders.length
    const pending = orders.filter((o) => o.status === 'Processing' || o.status === 'Packed').length
    const delivered = orders.filter((o) => o.status === 'Delivered').length
    const cancelled = orders.filter((o) => o.status === 'Cancelled').length
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + Number(o.total || 0), 0)
    return { total, pending, delivered, cancelled, revenue }
  }, [orders])

  const open = (o) => {
    setSel(o)
    setForm({
      status: o.status,
      courier: o.tracking?.courier || '',
      number: o.tracking?.number || '',
      note: o.tracking?.note || '',
    })
  }

  const save = async (e) => {
    e?.preventDefault()
    if (saving || !sel) return
    setSaving(true)
    const err = await updateOrder(sel.id, {
      status: form.status,
      tracking: { courier: form.courier, number: form.number, note: form.note },
    })
    setSaving(false)
    if (!err) {
      notify('Order updated')
      setSel(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting || delBusy) return
    setDelBusy(true)
    const err = await deleteOrder(deleting.id)
    setDelBusy(false)
    if (!err) {
      notify(`Order #${deleting.id} deleted`)
      setDeleting(null)
    }
  }

  const exportCsv = () => {
    if (!rows.length) return
    const head = ['Order ID', 'Date', 'Customer', 'Email', 'Payment', 'Status', 'Total', 'Courier', 'Tracking']
    const lines = rows.map((o) => [
      o.id,
      fdate(o.date),
      name(o),
      o.customer?.email || '',
      o.payment === 'cod' ? 'Cash on delivery' : 'Paid online',
      o.status,
      o.total,
      o.tracking?.courier || '',
      o.tracking?.number || '',
    ])
    const csv = [head, ...lines].map((r) => r.map(escapeCsv).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const brandSlug = String(settings?.storeName || 'pintersty').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store'
    a.download = `${brandSlug}-orders-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    notify(`Exported ${rows.length} order${rows.length === 1 ? '' : 's'}`)
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Orders & tracking</h1>
          <p>Update fulfillment statuses and add courier tracking numbers shown on the storefront Track Order page.</p>
        </div>
        <div className="mod-head-act">
          <button
            type="button"
            className="abtn ghost big"
            disabled={!rows.length}
            onClick={exportCsv}
          >
            <Svg n="download" size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="meta-strip" aria-label="Orders summary">
        <div className="meta-cell">
          <small>Total orders</small>
          <strong>{stats.total}</strong>
          <span>{stats.cancelled ? `${stats.cancelled} cancelled` : 'All time'}</span>
        </div>
        <div className="meta-cell">
          <small>To fulfill</small>
          <strong>{stats.pending}</strong>
          <span>Processing or packed</span>
        </div>
        <div className="meta-cell">
          <small>Delivered</small>
          <strong>{stats.delivered}</strong>
          <span>Completed shipments</span>
        </div>
        <div className="meta-cell">
          <small>Active revenue</small>
          <strong>{fmt(stats.revenue)}</strong>
          <span>Excludes cancelled</span>
        </div>
      </div>

      <DataTable
        rows={rows}
        pageSize={8}
        searchText={(o) => `${o.id} ${name(o)} ${o.customer?.email || ''} ${o.tracking?.number || ''}`}
        filters={[
          { key: 'status', label: 'All statuses', options: STATUSES, get: (o) => o.status },
          {
            key: 'pay',
            label: 'All payments',
            options: [
              { value: 'online', label: 'Paid online' },
              { value: 'cod', label: 'Cash on delivery' },
            ],
            get: (o) => o.payment,
          },
        ]}
        empty="No orders yet. Orders placed on the storefront show up here."
        columns={[
          { key: 'id', label: 'Order', render: (o) => <b className="adm-num">#{o.id}</b> },
          { key: 'date', label: 'Date', render: (o) => <span className="adm-num">{fdate(o.date)}</span> },
          {
            key: 'c',
            label: 'Customer',
            render: (o) => (
              <div className="cell2">
                <b>{name(o)}</b>
                <small>{o.customer?.email || '—'}</small>
              </div>
            ),
          },
          { key: 'items', label: 'Items', render: (o) => <span className="adm-num">{o.items.reduce((a, i) => a + i.qty, 0)}</span> },
          { key: 'total', label: 'Total', render: (o) => <b className="adm-num">{fmt(o.total)}</b> },
          {
            key: 'pay',
            label: 'Payment',
            render: (o) => (
              <span className={`ord-pay ${o.payment === 'cod' ? 'cod' : 'online'}`}>
                {o.payment === 'cod' ? 'COD' : 'Online'}
              </span>
            ),
          },
          {
            key: 'trk',
            label: 'Tracking',
            render: (o) =>
              o.tracking?.number ? (
                <div className="cell2">
                  <b className="adm-num">{o.tracking.number}</b>
                  <small>{o.tracking.courier || 'Courier added'}</small>
                </div>
              ) : (
                <span className="muted">Pending</span>
              ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (o) => (
              <AdmSelect
                compact
                tone={String(o.status || '').toLowerCase()}
                ariaLabel={`Order #${o.id} status`}
                value={o.status}
                onChange={async (val) => {
                  const err = await updateOrder(o.id, { status: val })
                  if (!err) notify(`Order #${o.id} set to ${val}`)
                }}
                options={STATUSES}
              />
            ),
          },
          {
            key: 'act',
            label: 'Actions',
            render: (o) => (
              <div className="acts">
                <IconBtn title="View / track" onClick={() => open(o)}>
                  <Svg n="eye" size={15} />
                </IconBtn>
                <IconBtn danger title="Delete" onClick={() => setDeleting(o)}>
                  <Svg n="trash" size={15} />
                </IconBtn>
              </div>
            ),
          },
        ]}
      />

      {sel && (
        <Modal
          title={`Order #${sel.id}`}
          subtitle={`${fdate(sel.date)} · ${sel.payment === 'cod' ? 'Cash on delivery' : 'Paid online'}`}
          onClose={() => !saving && setSel(null)}
          wide
          flush
        >
          <form className="tm-modal-form" onSubmit={save}>
            <div className="tm-modal-scroll">
              <div className="od-grid">
                <section className="od-col">
                  <div className="tm-sec-head">
                    <h3>Order items</h3>
                    <small>{(() => { const n = sel.items.reduce((a, i) => a + i.qty, 0); return `${n} item${n === 1 ? '' : 's'}` })()}</small>
                  </div>
                  <div className="od-items-card">
                    <table className="tbl mini">
                      <tbody>
                        {sel.items.map((i, idx) => (
                          <tr key={`${i.id}-${idx}`}>
                            <td className="od-item-name">{i.name}{i.color ? <small style={{ display: 'block', color: 'var(--muted, #8b6a7a)' }}>Colour: {i.color}</small> : null}</td>
                            <td className="adm-num muted" style={{ whiteSpace: 'nowrap' }}>× {i.qty}</td>
                            <td className="adm-num" style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(i.price * i.qty)}</td>
                          </tr>
                        ))}
                        {(() => {
                          const sub = sel.items.reduce((a, i) => a + Number(i.price || 0) * Number(i.qty || 0), 0)
                          const disc = Number(sel.discount || 0)
                          const ship = Math.max(0, Number(sel.total || 0) - (sub - disc))
                          return (
                            <>
                              <tr className="od-sub-row">
                                <td colSpan="2" className="muted">Subtotal</td>
                                <td className="adm-num" style={{ textAlign: 'right' }}>{fmt(sub)}</td>
                              </tr>
                              {disc > 0 && (
                                <tr className="od-disc-row">
                                  <td colSpan="2">Discount</td>
                                  <td className="adm-num" style={{ textAlign: 'right' }}>−{fmt(disc)}</td>
                                </tr>
                              )}
                              <tr className="od-sub-row">
                                <td colSpan="2" className="muted">Shipping</td>
                                <td className="adm-num" style={{ textAlign: 'right' }}>{ship === 0 ? 'Free' : fmt(ship)}</td>
                              </tr>
                              <tr className="od-total-row">
                                <td colSpan="2"><b>Total</b></td>
                                <td className="adm-num" style={{ textAlign: 'right' }}><b>{fmt(sel.total)}</b></td>
                              </tr>
                            </>
                          )
                        })()}
                      </tbody>
                    </table>
                  </div>

                  <div className="od-addr-card">
                    <div className="od-addr-head">
                      <strong>Shipping address</strong>
                      <Badge s={sel.payment === 'cod' ? 'cod' : 'paid'}>
                        {sel.payment === 'cod' ? 'COD' : 'Paid'}
                      </Badge>
                    </div>
                    <p className="addr">
                      <b>{name(sel)}</b><br />
                      {sel.customer?.email}{sel.customer?.phone ? ` · ${sel.customer.phone}` : ''}<br />
                      {[sel.customer?.address, sel.customer?.apt, sel.customer?.city, sel.customer?.state, sel.customer?.pin].filter(Boolean).join(', ') || 'No address provided'}
                    </p>
                  </div>
                </section>

                <section className="od-col">
                  <div className="tm-sec-head">
                    <h3>Fulfillment & tracking</h3>
                    <small>Visible to customer</small>
                  </div>
                  <div className="od-form">
                    <Field label="Order status">
                      <AdmSelect
                        fullWidth
                        tone={String(form.status || '').toLowerCase()}
                        value={form.status}
                        onChange={(val) => setForm({ ...form, status: val })}
                        options={STATUSES}
                      />
                    </Field>
                    <Field label="Courier partner">
                      <input
                        value={form.courier}
                        onChange={(e) => setForm({ ...form, courier: e.target.value })}
                        placeholder="e.g. Delhivery, India Post"
                      />
                    </Field>
                    <Field label="Tracking number">
                      <input
                        value={form.number}
                        onChange={(e) => setForm({ ...form, number: e.target.value })}
                        placeholder="AWB / consignment no."
                      />
                    </Field>
                    <Field label="Note to customer" hint="Shown on the Track Order page">
                      <textarea
                        rows={3}
                        value={form.note}
                        onChange={(e) => setForm({ ...form, note: e.target.value })}
                        placeholder="e.g. Packed with gift wrap and out for pickup"
                      />
                    </Field>
                  </div>
                </section>
              </div>
            </div>

            <footer className="tm-modal-foot">
              <span className="tm-foot-note">Current status: {sel.status}</span>
              <div className="tm-foot-btns">
                <button type="button" className="abtn ghost" disabled={saving} onClick={() => setSel(null)}>
                  Cancel
                </button>
                <button type="submit" className="abtn" aria-busy={saving} disabled={saving}>
                  {saving ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : 'Save changes'}
                </button>
              </div>
            </footer>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal
          title="Delete order"
          message={`Delete order #${deleting.id}? This cannot be undone.`}
          confirmLabel="Delete order"
          busy={delBusy}
          onCancel={() => !delBusy && setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
