import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { api } from '../../api.js'
import { Icon } from '../../components/Icons.jsx'

export default function Login() {
  const { login, setupAdmin } = useAdmin()
  const [needsSetup, setNeedsSetup] = useState(false)
  const [err, setErr] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    api('/api/admin/status')
      .then((r) => {
        if (active) setNeedsSetup(!r.hasAdmin)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    setBusy(true)
    const msg = needsSetup
      ? await setupAdmin(f.name, f.email, f.password)
      : await login(f.email, f.password)
    setErr(msg || '')
    setBusy(false)
  }

  return (
    <div className="alogin">
      <div className="alogin-layout">
        <aside className="alogin-side">
          <div className="alogin-brand">
            <img src="/logo.png" alt="Pinterstey" className="alogin-logo-img" />
            <small>Admin workspace</small>
          </div>
          <h2>Your store,<br />beautifully managed.</h2>
          <ul>
            <li><Icon n="package" size={16} /> Keep orders moving smoothly</li>
            <li><Icon n="heart" size={16} /> Curate products and collections</li>
            <li><Icon n="check" size={16} /> Make every update count</li>
          </ul>
        </aside>
        <form className="alogin-form" onSubmit={submit}>
          <span className="alogin-kicker">{needsSetup ? 'FIRST-TIME SETUP' : 'ADMIN SIGN IN'}</span>
          <h1>{needsSetup ? 'Create super admin' : 'Welcome back!'}</h1>
          <p>
            {needsSetup
              ? 'No admin account exists yet. Create your super admin account to open the dashboard.'
              : 'Sign in to manage your Pintersty store.'}
          </p>
          {needsSetup && (
            <label className="af">
              <span>Full name</span>
              <input name="name" type="text" autoComplete="name" placeholder="Super Admin" required />
            </label>
          )}
          <label className="af">
            <span>Email address</span>
            <input name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
          </label>
          <label className="af">
            <span>Password</span>
            <div className="pw">
              <input
                name="password"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                type={show ? 'text' : 'password'}
                minLength={needsSetup ? 6 : undefined}
                placeholder={needsSetup ? 'At least 6 characters' : 'Enter your password'}
                required
              />
              <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
          </label>
          {err && <div className="aerr">{err}</div>}
          <button className="abtn big" disabled={busy}>
            {busy ? (
              <><span className="btn-spin" aria-hidden="true" /> {needsSetup ? 'Creating account…' : 'Logging in…'}</>
            ) : needsSetup ? (
              'Create admin & continue'
            ) : (
              'Log in'
            )}
          </button>
          <Link to="/" className="back">← Back to store</Link>
        </form>
      </div>
    </div>
  )
}
