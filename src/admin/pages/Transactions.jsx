import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { Badge, DataTable, Stats, Svg, fmt } from '../ui.jsx'

const STATUS = { paid: ['paid', 'Paid'], created: ['pending', 'Awaiting payment'], failed: ['cancelled', 'Failed'] }
const METHOD = { upi: 'UPI', card: 'Card', netbanking: 'Netbanking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' }
const when = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) }

export default function Transactions() {
  const { notify } = useAdmin()
  const [data, setData] = useState(null)

  const load = () => api('/api/admin/transactions', { admin: true }).then(setData).catch((e) => { setData({ enabled: false, transactions: [] }); notify(e.message, 'error') })
  useEffect(() => { load() }, [])

  const rows = data?.transactions || []
  const stats = useMemo(() => {
    const paid = rows.filter((t) => t.status === 'paid')
    return {
      collected: paid.reduce((n, t) => n + t.amount, 0), paid: paid.length,
      pending: rows.filter((t) => t.status === 'created').length, failed: rows.filter((t) => t.status === 'failed').length,
    }
  }, [rows])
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

      <Stats label="Transaction summary" items={[
        { label: 'Collected', value: fmt(stats.collected), sub: 'From successful payments' },
        { label: 'Successful', value: stats.paid, sub: 'Payments received' },
        { label: 'Awaiting payment', value: stats.pending, sub: 'Opened, not finished yet' },
        { label: 'Failed', value: stats.failed, sub: 'Cancelled or declined' },
      ]} />

      <DataTable
        rows={rows}
        pageSize={15}
        rowKey="id"
        searchText={(t) => `${t.orderId} ${t.paymentId} ${t.customer} ${t.email}`}
        empty={data === null ? 'Loading…' : 'No online payments yet.'}
        filters={[
          { key: 'status', label: 'All statuses', options: [{ value: 'paid', label: 'Paid' }, { value: 'created', label: 'Awaiting payment' }, { value: 'failed', label: 'Failed' }], get: (t) => t.status },
        ]}
        columns={[
          { key: 'date', label: 'Date', render: (t) => <span>{when(t.paidAt || t.created)}</span> },
          { key: 'pay', label: 'Payment ID', render: (t) => (t.paymentId
            ? <b className="cp-code" role="button" tabIndex={0} title="Click to copy" onClick={() => copy(t.paymentId)}>{t.paymentId}<Svg n="copy" size={13} /></b>
            : <span style={{ color: '#a08d96' }}>—</span>) },
          { key: 'order', label: 'Order', render: (t) => <Link to="/admin/orders" className="link">#{t.orderId}</Link> },
          { key: 'cust', label: 'Customer', render: (t) => <div className="cell2"><b>{t.customer || '—'}</b><small>{t.email}</small></div> },
          { key: 'method', label: 'Method', render: (t) => METHOD[t.method] || t.method || '—' },
          { key: 'amt', label: 'Amount', render: (t) => <b className="adm-num">{fmt(t.amount)}</b> },
          { key: 'st', label: 'Status', render: (t) => {
            const [cls, label] = STATUS[t.status] || ['draft', t.status]
            return <div className="cell2"><Badge s={cls}>{label}</Badge>{t.status === 'failed' && t.error && <small title={t.error}>{t.error.slice(0, 34)}</small>}</div>
          } },
        ]}
      />
    </div>
  )
}
