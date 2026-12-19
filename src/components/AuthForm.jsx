import { useState } from 'react'
import { Icon } from './Icons.jsx'
import { api } from '../api.js'
import { useStore } from '../context/Store.jsx'

// Login / sign-up form backed by the customers table. Used by the popup and the /login page.
export default function AuthForm({ initialMode = 'login', heading = true }) {
  const { login } = useStore()
  const [mode, setMode] = useState(initialMode)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const f = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true); setError('')
    try {
      const r = await api(`/api/customer/${mode}`, { method: 'POST', body: f })
      login(r)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="auth-form">
      <div className="auth-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setError('') }}>Log in</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setError('') }}>Sign up</button>
      </div>
      {heading && <>
        <h1>{mode === 'login' ? 'Hello again!' : 'Join Pintersty'}</h1>
        <p className="muted">{mode === 'login' ? 'Log in to see your orders and wishlist.' : 'Create an account in a few seconds.'}</p>
      </>}
      <form onSubmit={submit} className="stack" key={mode}>
        {mode === 'signup' && <label className="fld"><Icon n="user" size={20} /><input name="name" required placeholder="Full name" autoComplete="name" /></label>}
        <label className="fld"><Icon n="mail" size={20} /><input name="email" type="email" required placeholder="Email address" autoComplete="email" /></label>
        <label className="fld"><Icon n="bag" size={20} /><input name="password" type={show ? 'text' : 'password'} required minLength={6} placeholder="Password (6+ characters)" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /><button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Icon n="eye" size={20} /></button></label>
        {error && <p role="alert" className="auth-err">{error}</p>}
        <button className="btn block big" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Please wait…</> : mode === 'login' ? 'Log in' : 'Create my account'}</button>
      </form>
    </div>
  )
}
