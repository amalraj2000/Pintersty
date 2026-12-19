import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { Icon } from '../../components/Icons.jsx'

export default function Login() {
  const { login } = useAdmin()
  const [err, setErr] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); setBusy(true); setErr((await login(f.email, f.password)) || ''); setBusy(false) }
  return (
    <div className="alogin">
      <div className="alogin-layout">
        <aside className="alogin-side">
          <span className="a-e e1"><Icon n="package" size={34} /></span><span className="a-e e2"><Icon n="gift" size={30} /></span><span className="a-e e3"><Icon n="flower" size={28} /></span><span className="a-e e4"><Icon n="sparkles" size={26} /></span>
          <div className="side-logo dark"><span>PINTERSTEY</span><small>Admin workspace</small></div>
          <h2>Your store,<br />beautifully managed.</h2>
          <ul><li><Icon n="package" size={16} /> Keep orders moving smoothly</li><li><Icon n="heart" size={16} /> Curate products and collections</li><li><Icon n="check" size={16} /> Make every update count</li></ul>
        </aside>
        <form className="alogin-form" onSubmit={submit}>
        <span className="alogin-kicker">ADMIN SIGN IN</span>
        <h1>Welcome back!</h1>
        <p>Sign in to manage your Pintersty store.</p>
        <label className="af"><span>Email address</span><input name="email" type="email" autoComplete="username" placeholder="you@example.com" required /></label>
        <label className="af"><span>Password</span><div className="pw"><input name="password" autoComplete="current-password" type={show ? 'text' : 'password'} placeholder="Enter your password" required /><button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>
        {err && <div className="aerr">{err}</div>}
        <button className="abtn big" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Logging in…</> : 'Log in'}</button>
        <Link to="/" className="back">← Back to store</Link>
        </form>
      </div>
    </div>
  )
}
