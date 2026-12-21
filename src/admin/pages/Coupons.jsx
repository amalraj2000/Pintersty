import { useEffect, useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Stats, Svg, Switch } from '../ui.jsx'

const blank = { code: '', type: 'percent', value: '10', minOrder: '0', maxDiscount: '0', usageLimit: '0', expires: '', active: true, isNew: true }
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const today = () => new Date().toISOString().slice(0, 10)
const state = (c) => (!c.active ? 'off' : c.expires && c.expires < today() ? 'expired' : c.usageLimit > 0 && c.used >= c.usageLimit ? 'used' : 'live')
const STATE_LABEL = { live: 'Live', off: 'Paused', expired: 'Expired', used: 'Fully used' }
const STATE_BADGE = { live: 'active', off: 'draft', expired: 'draft', used: 'low' }

export default function Coupons() {
  const { notify } = useAdmin()
  const [rows, setRows] = useState(null)
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const load = () => api('/api/admin/coupons', { admin: true }).then((r) => setRows(r.coupons || [])).catch((e) => { setRows([]); notify(e.message, 'error') })
  useEffect(() => { load() }, [])

  const stats = useMemo(() => {
    const l = rows || []
    return { total: l.length, live: l.filter((c) => state(c) === 'live').length, used: l.reduce((n, c) => n + c.used, 0) }
  }, [rows])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const code = f.code.trim().toUpperCase()
      await api(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'PUT', admin: true, body: { ...f, code } })
      await load(); notify(f.isNew ? 'Coupon created' : 'Coupon saved'); setF(null)
    } catch (x) { setErr(x.message || 'Could not save the coupon.') }
    setBusy(false)
  }
  const toggle = async (c) => {
    try { await api(`/api/admin/coupons/${encodeURIComponent(c.code)}`, { method: 'PUT', admin: true, body: { ...c, active: !c.active } }); await load() } catch (x) { notify(x.message, 'error') }
  }
  const del = async () => {
    setBusy(true)
    try { await api(`/api/admin/coupons/${encodeURIComponent(deleting.code)}`, { method: 'DELETE', admin: true }); setRows((l) => l.filter((c) => c.code !== deleting.code)); notify('Coupon deleted'); setDeleting(null) }
    catch (x) { notify(x.message, 'error') }
    setBusy(false)
  }
  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); notify(`Copied ${code}`) } catch { notify('Could not copy. Select and copy manually.', 'error') }
  }
  const edit = (c) => { setErr(''); setF({ ...c, value: String(c.value), minOrder: String(c.minOrder), maxDiscount: String(c.maxDiscount), usageLimit: String(c.usageLimit), isNew: false }) }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Coupons</h1>
          <p>Discount codes customers can apply at checkout.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={() => { setErr(''); setF({ ...blank }) }}><Svg n="plus" size={15} /> New coupon</button>
        </div>
      </div>

      <Stats label="Coupon summary" items={[
        { label: 'Coupons', value: stats.total, sub: 'Created' },
        { label: 'Live now', value: stats.live, sub: 'Customers can use these' },
        { label: 'Times used', value: stats.used, sub: 'Across all orders' },
      ]} />

      <DataTable
        rows={rows || []}
        pageSize={15}
        rowKey="code"
        searchText={(c) => c.code}
        empty={rows === null ? 'Loading…' : 'No coupons yet. Create one to offer a discount.'}
        columns={[
          { key: 'code', label: 'Code', render: (c) => <div className="cell2"><b role="button" tabIndex={0} className="cp-code" title="Click to copy" onClick={() => copy(c.code)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(c.code) } }}>{c.code}<Svg n="copy" size={13} /></b><small>{c.type === 'percent' ? `${c.value}% off${c.maxDiscount ? ` (up to ${money(c.maxDiscount)})` : ''}` : `${money(c.value)} off`}</small></div> },
          { key: 'min', label: 'Min. order', render: (c) => (c.minOrder ? money(c.minOrder) : '—') },
          { key: 'use', label: 'Used', render: (c) => `${c.used}${c.usageLimit ? ` / ${c.usageLimit}` : ''}` },
          { key: 'exp', label: 'Expires', render: (c) => c.expires || 'Never' },
          { key: 'st', label: 'Status', render: (c) => (
            <div className="stcell">
              <Switch on={c.active} onChange={() => toggle(c)} label={`Toggle ${c.code}`} />
              <Badge s={STATE_BADGE[state(c)]}>{STATE_LABEL[state(c)]}</Badge>
            </div>
          ) },
          { key: 'act', label: 'Actions', render: (c) => (
            <div className="acts">
              <IconBtn title={`Copy ${c.code}`} onClick={() => copy(c.code)}><Svg n="copy" size={15} /></IconBtn>
              <IconBtn title={`Edit ${c.code}`} onClick={() => edit(c)}><Svg n="edit" size={15} /></IconBtn>
              <IconBtn danger title={`Delete ${c.code}`} onClick={() => setDeleting(c)}><Svg n="trash" size={15} /></IconBtn>
            </div>
          ) },
        ]}
      />

      {f && (
        <Modal title={f.isNew ? 'New coupon' : `Edit ${f.code}`} onClose={() => !busy && setF(null)}>
          <form className="aform" onSubmit={save} noValidate>
            <Field label="Code" hint="Customers type this at checkout. Letters, numbers, - and _." span>
              <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })} maxLength={20} placeholder="CUTE10" disabled={!f.isNew} autoFocus />
            </Field>
            <Field label="Discount type">
              <select value={f.type} onChange={set('type')}>
                <option value="percent">Percentage (%)</option>
                <option value="flat">Fixed amount (₹)</option>
              </select>
            </Field>
            <Field label={f.type === 'percent' ? 'Percent off' : 'Rupees off'}>
              <input type="number" min="1" max={f.type === 'percent' ? 100 : undefined} step="any" value={f.value} onChange={set('value')} />
            </Field>
            <Field label="Minimum order (₹)" hint="0 = no minimum">
              <input type="number" min="0" value={f.minOrder} onChange={set('minOrder')} />
            </Field>
            {f.type === 'percent' && (
              <Field label="Max discount (₹)" hint="0 = no cap">
                <input type="number" min="0" value={f.maxDiscount} onChange={set('maxDiscount')} />
              </Field>
            )}
            <Field label="Usage limit" hint="0 = unlimited uses">
              <input type="number" min="0" value={f.usageLimit} onChange={set('usageLimit')} />
            </Field>
            <Field label="Expires on" hint="Leave empty for no expiry">
              <input type="date" value={f.expires} onChange={set('expires')} />
            </Field>
            <div className="af span checks">
              <label><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active</label>
            </div>
            {err && <p className="error span" role="alert">{err}</p>}
            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setF(null)}>Cancel</button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy}>{busy ? 'Saving…' : f.isNew ? 'Create coupon' : 'Save changes'}</button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && <ConfirmModal title="Delete coupon" confirmLabel="Delete" message={`Delete ${deleting.code}? Customers will no longer be able to use it.`} busy={busy} onCancel={() => setDeleting(null)} onConfirm={del} />}
    </div>
  )
}
