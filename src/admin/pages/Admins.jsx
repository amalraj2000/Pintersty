import { useState } from 'react'
import { PERMS, useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, Field, IconBtn, Ico, Modal, PageHead, Switch, fdate } from '../ui.jsx'

const blank = { name: '', email: '', phone: '', password: '', perms: ['orders'], status: 'active' }

export default function Admins() {
  const { admins, me, saveAdmin, deleteAdmin, notify } = useAdmin()
  const [f, setF] = useState(null)
<<<<<<< HEAD
  const save = async (e) => {
    e.preventDefault()
    const err = await saveAdmin(f.id ? { ...f, password: f.password || undefined } : f)
=======
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const err = await saveAdmin(f.id ? { ...f, password: f.password || undefined } : f)
    setBusy(false)
>>>>>>> development
    if (!err) { notify(f.id ? 'Admin updated' : 'Sub admin added'); setF(null) }
  }
  const togglePerm = (k) => setF({ ...f, perms: f.perms.includes(k) ? f.perms.filter((x) => x !== k) : [...f.perms, k] })
  return (
    <>
      <PageHead title="Admins" sub="Add sub-admins and choose which sections each one can use."><button className="abtn" onClick={() => setF({ ...blank })}>+ Add sub admin</button></PageHead>
      <DataTable rows={admins} pageSize={10} searchText={(a) => `${a.name} ${a.email}`} columns={[
        { key: 'name', label: 'Admin', render: (a) => <div className="who2"><span className="av">{a.name[0]}</span><div className="cell2"><b>{a.name}{a.id === me.id && ' (you)'}</b><small>{a.email}</small></div></div> },
        { key: 'role', label: 'Role', render: (a) => <Badge s={a.role}>{a.role === 'super' ? 'Super admin' : 'Sub admin'}</Badge> },
        { key: 'perms', label: 'Access', render: (a) => a.role === 'super' ? <span className="muted">Everything</span> : <div className="chips2">{a.perms.length ? a.perms.map((p) => <span key={p}>{PERMS.find((x) => x[0] === p)?.[1]}</span>) : <span className="muted">None</span>}</div> },
        { key: 'created', label: 'Added', render: (a) => fdate(a.created) },
        { key: 'status', label: 'Status', render: (a) => a.role === 'super' ? <Badge s="active" /> : <div className="stcell"><Switch on={a.status === 'active'} onChange={(v) => saveAdmin({ id: a.id, status: v ? 'active' : 'disabled' })} label="Toggle status" /><Badge s={a.status} /></div> },
        { key: 'act', label: 'Actions', render: (a) => a.role === 'super' ? <span className="muted">—</span> : <div className="acts"><IconBtn title="Edit" onClick={() => setF({ ...a, password: '' })}><Ico n="edit" /></IconBtn><IconBtn danger title="Remove" onClick={() => confirm(`Remove ${a.name}?`) && deleteAdmin(a.id)}><Ico n="trash" /></IconBtn></div> },
      ]} />
      {f && (
        <Modal title={f.id ? 'Edit sub admin' : 'Add sub admin'} onClose={() => setF(null)}>
          <form className="aform" onSubmit={save}>
            <Field label="Full name" span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label={f.id ? 'New password' : 'Password'} hint={f.id ? 'Leave empty to keep the current one' : 'At least 6 characters'} span><input type="text" minLength={6} required={!f.id} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
            <div className="af span"><span>Can access</span><div className="checks">{PERMS.map(([k, l]) => <label key={k}><input type="checkbox" checked={f.perms.includes(k)} onChange={() => togglePerm(k)} /> {l}</label>)}</div></div>
<<<<<<< HEAD
            <div className="aform-act span"><button type="button" className="abtn ghost" onClick={() => setF(null)}>Cancel</button><button className="abtn">Save</button></div>
=======
            <div className="aform-act span"><button type="button" className="abtn ghost" disabled={busy} onClick={() => setF(null)}>Cancel</button><button className="abtn" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : 'Save'}</button></div>
>>>>>>> development
          </form>
        </Modal>
      )}
    </>
  )
}
