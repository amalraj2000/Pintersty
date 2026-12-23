import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { Badge, DataTable, Field, Modal, Stats, Svg, Switch, fmt } from '../ui.jsx'

const STATUS = { paid: ['paid', 'Paid'], created: ['pending', 'Awaiting payment'], failed: ['cancelled', 'Failed'], refunded: ['draft', 'Refunded'] }
const METHOD = { upi: 'UPI', card: 'Card', netbanking: 'Netbanking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' }
const when = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) }

export default function Transactions() {
  const { notify, reload } = useAdmin()
  const [data, setData] = useState(null)
  const [rf, setRf] = useState(null) // transaction being refunded
  const [rfAmt, setRfAmt] = useState('')
  const [rfWhy, setRfWhy] = useState('')
  const [rfErr, setRfErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sp, setSp] = useSearchParams()

  const load = () => api('/api/admin/transactions', { admin: true }).then(setData).catch((e) => { setData({ enabled: false, transactions: [] }); notify(e.message, 'error') })
  useEffect(() => { load() }, [])

  const rows = data?.transactions || []
  // coming from Orders -> Cancel on a paid online order: open that payment's refund window straight away
  useEffect(() => {
    const oid = sp.get('refund'); if (!oid || !data) return
    const t = rows.find((x) => x.orderId === oid && x.status === 'paid' && x.amount - x.refunded > 0.001)
    if (t) { setRf(t); setRfAmt(String(Math.round((t.amount - t.refunded) * 100) / 100)); setRfWhy('Order cancelled'); setRfErr('') }
    else notify(`There is no online payment left to refund for order #${oid}.`, 'error')
    setSp({}, { replace: true })
  }, [data])
  const stats = useMemo(() => {
    const paid = rows.filter((t) => t.status === 'paid' || t.status === 'refunded')
    return {
      collected: paid.reduce((n, t) => n + t.amount - t.refunded, 0), paid: paid.length, refunded: rows.reduce((n, t) => n + t.refunded, 0),
      pending: rows.filter((t) => t.status === 'created').length, failed: rows.filter((t) => t.status === 'failed').length,
    }
  }, [rows])
  const refund = async (e) => {
    e.preventDefault()
    setBusy(true); setRfErr('')
    try {
      const r = await api(`/api/admin/transactions/${encodeURIComponent(rf.id)}/refund`, { method: 'POST', admin: true, timeout: 30000, body: { amount: rfAmt, reason: rfWhy } })
      notify(r.full ? `Payment fully refunded${r.cancelled ? ' and the order was cancelled' : ''}` : `Refunded ${fmt(r.amount)}`); setRf(null); await load(); if (r.full) reload() // refresh Orders: it is now cancelled
    } catch (x) { setRfErr(x.message || 'The refund could not be processed.') }
    setBusy(false)
  }
  const toggleOnline = async (on) => {
    setBusy(true)
    try { await api('/api/admin/payments/online', { method: 'PUT', admin: true, body: { on } }); setData((d) => ({ ...d, switchOn: on })); notify(on ? 'Online payment is on: customers can pay with Razorpay' : 'Online payment is off: checkout now offers cash on delivery only') }
    catch (x) { notify(x.message || 'Could not change this.', 'error') }
    setBusy(false)
  }
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); notify(`Copied ${text}`) } catch { notify('Could not copy.', 'error') } }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Transactions</h1>
          <p>Online payments taken through Razorpay. Cash on delivery orders are not listed here.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn ghost big" onClick={load}><Svg n="reset" size={15} /> Refresh</button>
        </div>
      </div>

      {data && !data.enabled && (
        <div className="card" style={{ padding: '14px 18px', marginBottom: 14, borderLeft: '4px solid #e6a100' }}>
          <b>Online payment is switched off.</b> Add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> to the server environment (and redeploy) to let customers pay online.
        </div>
      )}

      {data && (
        <div className="card" style={{ padding: '14px 18px', marginBottom: 14 }}>
          <div className="toggle-row">
            <div className="toggle-row-txt">
              <strong>Accept online payments</strong>
              <small>{!data.enabled ? 'Razorpay keys are not set on the server yet, so online payment is unavailable whatever this switch says.' : data.switchOn ? 'Customers can pay with UPI, cards, netbanking and wallets at checkout.' : 'Switched off: checkout shows cash on delivery only. Existing transactions and refunds are not affected.'}</small>
            </div>
            <Switch on={data.switchOn} onChange={toggleOnline} disabled={busy || !data.canToggle} label="Toggle online payments" />
          </div>
        </div>
      )}

      <Stats cols={5} label="Transaction summary" items={[
        { label: 'Collected', value: fmt(stats.collected), sub: 'After refunds' },
        { label: 'Successful', value: stats.paid, sub: 'Payments received' },
        { label: 'Refunded', value: fmt(stats.refunded), sub: 'Sent back to customers' },
        { label: 'Awaiting payment', value: stats.pending, sub: 'Opened, not finished yet' },
        { label: 'Failed', value: stats.failed, sub: 'Cancelled or declined' },
      ]} />

      <div className="tx-fit">
      <DataTable
        rows={rows}
        pageSize={15}
        rowKey="id"
        searchText={(t) => `${t.orderId} ${t.paymentId} ${t.customer} ${t.email}`}
        empty={data === null ? 'Loading…' : 'No online payments yet.'}
        filters={[
          { key: 'status', label: 'All statuses', options: [{ value: 'paid', label: 'Paid' }, { value: 'created', label: 'Awaiting payment' }, { value: 'failed', label: 'Failed' }, { value: 'refunded', label: 'Refunded' }], get: (t) => t.status },
        ]}
        columns={[
          { key: 'date', label: 'Date', render: (t) => <span>{when(t.paidAt || t.created)}</span> },
          { key: 'pay', label: 'Payment ID', render: (t) => (t.paymentId
            ? <b className="cp-code" role="button" tabIndex={0} title="Click to copy" onClick={() => copy(t.paymentId)}>{t.paymentId}<Svg n="copy" size={13} /></b>
            : <span style={{ color: '#a08d96' }}>—</span>) },
          { key: 'order', label: 'Order', render: (t) => <Link to={`/admin/orders?order=${encodeURIComponent(t.orderId)}`} className="link">#{t.orderId}</Link> },
          { key: 'cust', label: 'Customer', render: (t) => <div className="cell2"><b>{t.customer || '—'}</b><small>{t.email}</small></div> },
          { key: 'method', label: 'Method', render: (t) => METHOD[t.method] || t.method || '—' },
          { key: 'amt', label: 'Amount', render: (t) => <b className="adm-num">{fmt(t.amount)}</b> },
          { key: 'st', label: 'Status', render: (t) => {
            const partly = t.status === 'paid' && t.refunded > 0
            const [cls, label] = partly ? ['low', 'Partly refunded'] : STATUS[t.status] || ['draft', t.status]
            return <div className="cell2"><Badge s={cls}>{label}</Badge>{t.refunded > 0 && <small>{fmt(t.refunded)} refunded</small>}{t.status === 'failed' && t.error && <small title={t.error}>{t.error.slice(0, 34)}</small>}</div>
          } },
          { key: 'act', label: 'Actions', render: (t) => (
            <div className="acts">
              <Link to={`/admin/orders?order=${encodeURIComponent(t.orderId)}`} className="abtn ghost sm" title={`View order #${t.orderId}`}><Svg n="eye" size={13} /> View order</Link>
              {data?.canRefund && t.paymentId && t.status === 'paid' && t.amount - t.refunded > 0.001 && (
                <button type="button" className="abtn ghost sm" onClick={() => { setRf(t); setRfAmt(String(Math.round((t.amount - t.refunded) * 100) / 100)); setRfWhy(''); setRfErr('') }}>Refund</button>
              )}
            </div>
          ) },
        ]}
      />
      </div>

      {rf && (
        <Modal title="Refund payment" subtitle={`Order #${rf.orderId} · ${rf.paymentId}`} onClose={() => !busy && setRf(null)}>
          <form className="aform" onSubmit={refund} noValidate>
            <p className="span" style={{ margin: 0 }}>A full refund also cancels the order (and puts its items back in stock if they have not shipped).</p>
            <p className="span" style={{ margin: 0 }}>Paid <b>{fmt(rf.amount)}</b>{rf.refunded > 0 && <> · already refunded <b>{fmt(rf.refunded)}</b></>}. The money goes back to the customer's original payment method, usually in 5–7 working days.</p>
            <Field label="Refund amount (₹)" hint={`Up to ${fmt(Math.round((rf.amount - rf.refunded) * 100) / 100)}. Lower it for a partial refund.`} span>
              <input type="number" min="1" step="any" max={rf.amount - rf.refunded} value={rfAmt} onChange={(e) => setRfAmt(e.target.value)} autoFocus />
            </Field>
            <Field label="Reason (optional)" span>
              <input value={rfWhy} maxLength={200} onChange={(e) => setRfWhy(e.target.value)} placeholder="e.g. Item out of stock" />
            </Field>
            {rfErr && <p className="error span" role="alert">{rfErr}</p>}
            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setRf(null)}>Cancel</button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy}>{busy ? 'Refunding…' : `Refund ${fmt(rfAmt)}`}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
