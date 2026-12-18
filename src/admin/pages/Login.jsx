import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'

export default function Login() {
  const { login } = useAdmin()
  const [err, setErr] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); setBusy(true); setErr((await login(f.email, f.password)) || ''); setBusy(false) }
  return (
    <div className="alogin">
      <form className="alogin-card" onSubmit={submit}>
        <div className="side-logo dark"><span>PINTERSTEY</span><small>Admin</small></div>
        <h1>Sign in</h1>
        <p>Enter your details to manage the store.</p>
        <label className="af"><span>Email</span><input name="email" type="email" required /></label>
        <label className="af"><span>Password</span><div className="pw"><input name="password" type={show ? 'text' : 'password'} required /><button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>
        {err && <div className="aerr">{err}</div>}
<<<<<<< HEAD
        <button className="abtn big" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
=======
        <button className="abtn big" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Logging in…</> : 'Log in'}</button>
>>>>>>> development
        <Link to="/" className="back">Back to store</Link>
      </form>
    </div>
  )
}
