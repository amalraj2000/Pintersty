import { useEffect, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { compressImage, IMAGE_ACCEPT } from '../imgutil.js'
import { Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, Switch } from '../ui.jsx'

const blank = { name: '', image: '', active: true, isNew: true }

export default function FreeGifts() {
  const { notify } = useAdmin()
  const [rows, setRows] = useState(null)
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const load = () => api('/api/admin/free-gifts', { admin: true }).then((r) => setRows(r.gifts || [])).catch((e) => { setRows([]); notify(e.message, 'error') })
  useEffect(() => { load() }, [])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const url = f.isNew ? '/api/admin/free-gifts' : `/api/admin/free-gifts/${f.id}`
      await api(url, { method: f.isNew ? 'POST' : 'PUT', admin: true, body: { name: f.name, image: f.image, active: f.active } })
      await load(); notify(f.isNew ? 'Free gift added' : 'Free gift saved'); setF(null)
    } catch (x) { setErr(x.message || 'Could not save the gift.') }
    setBusy(false)
  }
  const toggle = async (g) => {
    try { await api(`/api/admin/free-gifts/${g.id}`, { method: 'PUT', admin: true, body: { ...g, active: !g.active } }); await load() } catch (x) { notify(x.message, 'error') }
  }
  const del = async () => {
    setBusy(true)
    try { await api(`/api/admin/free-gifts/${deleting.id}`, { method: 'DELETE', admin: true }); setRows((l) => l.filter((g) => g.id !== deleting.id)); notify('Free gift deleted'); setDeleting(null) }
    catch (x) { notify(x.message, 'error') }
    setBusy(false)
  }
  const pick = async (file) => {
    if (!file) return
    setErr('')
    try { setF((cur) => ({ ...cur, uploading: true })); const img = await compressImage(file, { max: 500, quality: 0.85, cap: 60 * 1024 }); setF((cur) => ({ ...cur, image: img, uploading: false })) }
    catch (x) { setErr(x.message); setF((cur) => ({ ...cur, uploading: false })) }
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Free gifts</h1>
          <p>The gifts customers can choose from at checkout when their order earns one (₹499 → 1, ₹999 → 2, ₹1499 → 3).</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={() => { setErr(''); setF({ ...blank }) }}><Svg n="plus" size={15} /> New free gift</button>
        </div>
      </div>

      <DataTable
        rows={rows || []}
        pageSize={15}
        rowKey="id"
        searchText={(g) => g.name}
        empty={rows === null ? 'Loading…' : 'No free gifts yet. Add one so customers can pick it at checkout.'}
        columns={[
          { key: 'img', label: 'Photo', render: (g) => (g.image ? <img src={g.image} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 10 }} /> : <span style={{ fontSize: 26 }}>🎁</span>) },
          { key: 'name', label: 'Gift', render: (g) => <b>{g.name}</b> },
          { key: 'st', label: 'Status', render: (g) => (
            <div className="stcell">
              <Switch on={g.active} onChange={() => toggle(g)} label={`Toggle ${g.name}`} />
              <Badge s={g.active ? 'active' : 'draft'}>{g.active ? 'Offered' : 'Hidden'}</Badge>
            </div>
          ) },
          { key: 'act', label: 'Actions', render: (g) => (
            <div className="acts">
              <IconBtn title="Edit" onClick={() => { setErr(''); setF({ ...g, isNew: false }) }}><Svg n="edit" size={15} /></IconBtn>
              <IconBtn danger title="Delete" onClick={() => setDeleting(g)}><Svg n="trash" size={15} /></IconBtn>
            </div>
          ) },
        ]}
      />

      {f && (
        <Modal title={f.isNew ? 'New free gift' : `Edit ${f.name}`} onClose={() => !busy && setF(null)}>
          <form className="aform" onSubmit={save} noValidate>
            <Field label="Gift name" span>
              <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} placeholder="Heart keychain" autoFocus />
            </Field>
            <Field label="Photo" hint="Shown to customers when they choose" span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {f.image ? <img src={f.image} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12 }} /> : <span style={{ fontSize: 36 }}>🎁</span>}
                <input type="file" accept={IMAGE_ACCEPT} disabled={f.uploading} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
                {f.image && <button type="button" className="abtn ghost" onClick={() => setF({ ...f, image: '' })}>Remove</button>}
              </div>
            </Field>
            <div className="af span checks">
              <label><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Offered at checkout</label>
            </div>
            {err && <p className="error span" role="alert">{err}</p>}
            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setF(null)}>Cancel</button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy || f.uploading}>{busy ? 'Saving…' : f.isNew ? 'Add gift' : 'Save changes'}</button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && <ConfirmModal title="Delete free gift" confirmLabel="Delete" message={`Delete ${deleting.name}? Customers will no longer see it at checkout.`} busy={busy} onCancel={() => setDeleting(null)} onConfirm={del} />}
    </div>
  )
}
