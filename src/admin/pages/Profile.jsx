import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Badge, Field, PageHead, fdate } from '../ui.jsx'

export default function Profile() {
  const { me, saveProfile, changePassword, notify } = useAdmin()
  const [f, setF] = useState({ name: me.name, email: me.email, phone: me.phone || '' })
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
<<<<<<< HEAD
  const saveP = (e) => { e.preventDefault(); saveProfile(f) }
  const savePw = (e) => {
    e.preventDefault()
    if (pw.next.length < 6) return notify('New password needs 6+ characters')
    if (pw.next !== pw.again) return notify('Passwords do not match')
    changePassword(pw.cur, pw.next).then((err) => !err && setPw({ cur: '', next: '', again: '' }))
=======
  const [busyP, setBusyP] = useState(false)
  const [busyPw, setBusyPw] = useState(false)
  const saveP = async (e) => {
    e.preventDefault()
    if (busyP) return
    setBusyP(true)
    await saveProfile(f)
    setBusyP(false)
  }
  const savePw = async (e) => {
    e.preventDefault()
    if (busyPw) return
    if (pw.next.length < 6) return notify('New password needs 6+ characters')
    if (pw.next !== pw.again) return notify('Passwords do not match')
    setBusyPw(true)
    const err = await changePassword(pw.cur, pw.next)
    setBusyPw(false)
    if (!err) setPw({ cur: '', next: '', again: '' })
>>>>>>> development
  }
  return (
    <>
      <PageHead title="My profile" sub="Your personal details and password." />
      <div className="prof-grid">
        <div className="card pcard2"><span className="av big">{me.name[0]}</span><h2>{me.name}</h2><p>{me.email}</p><Badge s={me.role}>{me.role === 'super' ? 'Super admin' : 'Sub admin'}</Badge><small>Member since {fdate(me.created)}</small></div>
        <form className="card aform" onSubmit={saveP}><h3 className="span">Details</h3>
          <Field label="Full name" span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Email"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
<<<<<<< HEAD
          <div className="aform-act span"><button className="abtn">Save details</button></div>
=======
          <div className="aform-act span"><button className="abtn" disabled={busyP}>{busyP ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : 'Save details'}</button></div>
>>>>>>> development
        </form>
        <form className="card aform" onSubmit={savePw}><h3 className="span">Change password</h3>
          <Field label="Current password" span><input type="password" required value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></Field>
          <Field label="New password"><input type="password" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="Confirm new password"><input type="password" required value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
<<<<<<< HEAD
          <div className="aform-act span"><button className="abtn">Update password</button></div>
=======
          <div className="aform-act span"><button className="abtn" disabled={busyPw}>{busyPw ? <><span className="btn-spin" aria-hidden="true" /> Updating…</> : 'Update password'}</button></div>
>>>>>>> development
        </form>
      </div>
    </>
  )
}
