import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from './Icons.jsx'
import { api } from '../api.js'
import GoogleButton from './GoogleButton.jsx'
import { useStore } from '../context/Store.jsx'

// Login / sign-up form backed by the customers table. Used by the popup and the /login page.
export default function AuthForm({ initialMode = 'login', heading = true }) {
  const { login } = useStore()
  const [mode, setMode] = useState(initialMode)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [googleOk, setGoogleOk] = useState(null) // null = still checking, true / false once known
  const [emailOpen, setEmailOpen] = useState(false) // Google first: the email form stays hidden until the customer asks for it
  const root = useRef(null)
  const busyFlip = useRef(false)

  // switching tabs flips the whole popup card (or the form, on the /login page) like a coin
  const switchTo = (m) => {
    if (m === mode || busyFlip.current) return
    const el = root.current?.closest('.auth-modal') || root.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { setMode(m); setError(''); return }
    busyFlip.current = true
    el.style.willChange = 'transform, opacity'
    el.style.animation = 'none' // the popup's opening animation must not replay when the flip classes change
    el.classList.add('flip-out')
    const h0 = el.offsetHeight
    setTimeout(() => {
      flushSync(() => { setMode(m); setError('') })
      // glide to the new height instead of snapping (sign up has one more field)
      el.style.height = 'auto'
      const h1 = el.offsetHeight
      if (h1 !== h0) {
        el.style.height = h0 + 'px'; el.style.overflow = 'hidden'
        void el.offsetHeight
        el.style.transition = 'height .19s cubic-bezier(.2,.9,.3,1)'
        el.style.height = h1 + 'px'
      }
      el.classList.remove('flip-out'); el.classList.add('flip-in')
      setTimeout(() => { el.classList.remove('flip-in'); el.style.willChange = ''; el.style.height = ''; el.style.overflow = ''; el.style.transition = ''; busyFlip.current = false }, 200)
    }, 70)
  }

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
    <div className="auth-form" ref={root}>
      <div className={`auth-tabs ${mode === 'signup' ? 'is-signup' : ''}`} role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchTo('login')}>Log in</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => switchTo('signup')}>Sign up</button>
      </div>
      {heading && <>
        <h1>{mode === 'login' ? 'Hello again!' : 'Join Pinterstey'}</h1>
        <p className="muted">{mode === 'login' ? 'Log in to see your orders and wishlist.' : 'Create an account in a few seconds.'}</p>
      </>}
      <GoogleButton onLogin={login} onError={setError} onAvailable={setGoogleOk} />
      {googleOk && !emailOpen && (
        <button type="button" className="auth-alt" onClick={() => setEmailOpen(true)}>
          {mode === 'login' ? 'Log in with email instead' : 'Sign up with email instead'}
        </button>
      )}
      {googleOk && error && !emailOpen && <p role="alert" className="auth-err">{error}</p>}
      {(googleOk === false || emailOpen) && <form onSubmit={submit} className="stack auth-email-form" key={mode}>
        {mode === 'signup' && <label className="fld"><input name="name" required placeholder="Full name" autoComplete="name" /></label>}
        <label className="fld"><input name="email" type="email" required placeholder="Email address" autoComplete="email" /></label>
        <label className="fld"><input name="password" type={show ? 'text' : 'password'} required minLength={8} placeholder="Password (8+ letters and numbers)" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /><button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Icon n="eye" size={20} /></button></label>
        {error && <p role="alert" className="auth-err">{error}</p>}
        <button className="btn block big" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Please wait…</> : mode === 'login' ? 'Log in' : 'Create my account'}</button>
      </form>}
    </div>
  )
}
