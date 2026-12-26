import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../api.js'
import { useAdmin } from '../adminStore.jsx'
import { AdmSelect, Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, fdate, fmt, Stats } from '../ui.jsx'
import { STATUSES } from './Dashboard.jsx'
import { giftsEarned } from '../../data/products.js'

function escapeCsv(val) {
  const s = String(val ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const payLabel = (o) => (o.payment === 'cod' ? 'Cash on delivery' : o.payStatus === 'paid' ? 'Paid online' : o.payStatus === 'refunded' ? 'Refunded' : o.payStatus === 'failed' ? 'Online payment failed' : 'Awaiting online payment')

export default function Orders() {
  const { orders, settings, updateOrder, deleteOrder, notify, reload, can } = useAdmin()
  const nav = useNavigate()
  const [refundAsk, setRefundAsk] = useState(null) // paid online order the admin wants to cancel: confirm, then go to the refund popup
  const [sel, setSel] = useState(null)
  const [qs, setQs] = useSearchParams()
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

  // /admin/orders?order=PT123 (from the Transactions page) opens that order straight away
  const wanted = qs.get('order')
  useEffect(() => {
    if (!wanted) return
    const o = orders.find((x) => x.id === wanted)
    if (o) { open(o); setQs({}, { replace: true }) }
  }, [wanted, orders.length])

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
    // cancelling an order that was paid online means refunding it first: ask, refund, and only then is it cancelled
    if (form.status === 'Cancelled' && sel.status !== 'Cancelled' && sel.payment === 'online' && sel.payStatus === 'paid') {
      if (!can('refunds')) { notify('This order was paid online. Only an admin who can refund payments can cancel it.', 'error'); return }
      if (sel.status !== 'Processing') { notify('Only an order that is still Processing can be cancelled.', 'error'); return }
      setRefundAsk(sel); return // paid online: confirm, then refund on the Transactions page
    }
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
      payLabel(o),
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
    const brandSlug = String(settings?.storeName || 'pinterstey').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store'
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

      <Stats label="Orders summary" items={[
        { label: 'Total orders', value: stats.total, sub: <>{stats.cancelled ? `${stats.cancelled} cancelled` : 'All time'}</> },
        { label: 'To fulfill', value: stats.pending, sub: 'Processing or packed' },
        { label: 'Delivered', value: stats.delivered, sub: 'Completed shipments' },
        { label: 'Active revenue', value: fmt(stats.revenue), sub: 'Excludes cancelled' },
      ]} />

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
          {
            key: 'gw',
            label: 'Gift wrap: all',
            options: [
              { value: 'yes', label: 'Gift wrap needed' },
              { value: 'no', label: 'No gift wrap' },
            ],
            get: (o) => (o.customer?.giftWrap ? 'yes' : 'no'),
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
                {o.payment === 'cod' ? 'COD' : o.payStatus === 'paid' ? 'Online' : o.payStatus === 'refunded' ? 'Refunded' : o.payStatus === 'failed' ? 'Failed' : 'Unpaid'}
              </span>
            ),
          },
          {
            key: 'gw',
            label: 'Gift wrap',
            render: (o) => (o.customer?.giftWrap ? <span className="ord-gw yes">🎀 Needed</span> : <span className="ord-gw no">Not needed</span>),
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
                  if (val === 'Cancelled' && o.status !== 'Cancelled') {
                    if (o.status !== 'Processing') { notify('Only an order that is still Processing can be cancelled.', 'error'); return }
                    if (o.payment === 'online' && o.payStatus === 'paid') {
                      if (!can('refunds')) { notify('This order was paid online. Only an admin who can refund payments can cancel it.', 'error'); return }
                      setRefundAsk(o); return // paid online: confirm, then refund on the Transactions page
                    }
                  }
                  const err = await updateOrder(o.id, { status: val })
                  if (!err) notify(`Order #${o.id} set to ${val}`)
                }}
                options={o.status === 'Processing' || o.status === 'Cancelled' ? STATUSES : STATUSES.filter((x) => x !== 'Cancelled')}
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
          subtitle={`${fdate(sel.date)} · ${payLabel(sel)}`}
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
                            <td className="od-item-name">{i.name}{i.color ? <small style={{ display: 'block', color: 'var(--muted, #8b6a7a)' }}>{i.color}</small> : null}</td>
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
                      <Badge s={sel.payment === 'cod' ? 'cod' : sel.payStatus === 'paid' ? 'paid' : sel.payStatus === 'refunded' ? 'draft' : sel.payStatus === 'failed' ? 'cancelled' : 'pending'}>
                        {sel.payment === 'cod' ? 'COD' : sel.payStatus === 'paid' ? 'Paid' : sel.payStatus === 'refunded' ? 'Refunded' : sel.payStatus === 'failed' ? 'Failed' : 'Awaiting payment'}
                      </Badge>
                    </div>
                    <p className="addr">
                      <b>{name(sel)}</b><br />
                      {sel.customer?.email}{sel.customer?.phone ? ` · ${sel.customer.phone}` : ''}<br />
                      {[sel.customer?.address, sel.customer?.apt, sel.customer?.city, sel.customer?.state, sel.customer?.pin].filter(Boolean).join(', ') || 'No address provided'}
                    </p>
                    {sel.customer?.giftWrap && <div className="od-gift"><p>🎀 <b>Gift wrap requested</b> — pack this order as a gift.</p></div>}
                    {giftsEarned(sel) > 0 && (
                      <div className="od-gift">
                        <p>🎁 <b>Free gifts: {giftsEarned(sel)}</b> — add {giftsEarned(sel)} free gift{giftsEarned(sel) > 1 ? 's' : ''} to the parcel.{!sel.customer?.giftPicks?.length && ' (The customer made no choice.)'}</p>
                        {sel.customer?.giftPicks?.length > 0 && (
                          <>
                            <small className="od-gift-h">Customer chose:</small>
                            <div className="od-gpicks">
                              {sel.customer.giftPicks.map((g) => (
                                <button type="button" className="od-gpick" key={g.id} title="View this gift in Free gifts" onClick={() => nav(`/admin/free-gifts?gift=${g.id}`)}>
                                  <span className="od-gimg"><img src={`/api/media/g/${g.id}${g.v ? `?v=${g.v}` : ''}`} alt="" loading="lazy" onError={(e) => { e.currentTarget.replaceWith(document.createTextNode('🎁')) }} /></span>
                                  <b>{g.name}</b>
                                  <Svg n="view" size={14} />
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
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
                        options={sel.status === 'Processing' || sel.status === 'Cancelled' ? STATUSES : STATUSES.filter((x) => x !== 'Cancelled')} // only Processing orders can be cancelled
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

      {refundAsk && (
        <ConfirmModal
          title="Cancel and refund this order?"
          message={<>Order <b>#{refundAsk.id}</b> was paid online, so cancelling it means refunding <b>{fmt(Math.max(0, refundAsk.total - (refundAsk.refunded || 0)))}</b> to the customer. You will go to the Transactions page to confirm the refund. The order becomes <b>Cancelled</b> once the refund succeeds.</>}
          confirmLabel="Continue to refund"
          onCancel={() => setRefundAsk(null)}
          onConfirm={() => { const id = refundAsk.id; setRefundAsk(null); setSel(null); nav(`/admin/transactions?refund=${encodeURIComponent(id)}`) }}
        />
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
