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
        <h1>Welcome back 👋</h1>
        <p>Log in to manage your store.</p>
        <label className="af"><span>Email</span><input name="email" type="email" required defaultValue="admin@pintersty.com" /></label>
        <label className="af"><span>Password</span><div className="pw"><input name="password" type={show ? 'text' : 'password'} required /><button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>
        {err && <div className="aerr">{err}</div>}
        <button className="abtn big" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <small className="hint">Demo login: <b>admin@pintersty.com</b> / <b>admin123</b>. Change it in My Profile.</small>
        <Link to="/" className="back">← Back to store</Link>
      </form>
    </div>
  )
}
