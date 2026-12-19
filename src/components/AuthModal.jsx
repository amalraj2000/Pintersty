import { useEffect } from 'react'
import { useStore } from '../context/Store.jsx'
import { Icon } from './Icons.jsx'
import AuthForm from './AuthForm.jsx'

// Shown when a visitor taps "Add to Pouch" without being logged in.
export default function AuthModal() {
  const { auth, closeAuth } = useStore()
  useEffect(() => {
    if (!auth) return
    const onKey = (e) => e.key === 'Escape' && closeAuth()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [auth, closeAuth])
  if (!auth) return null
  return (
    <div className="modal auth-modal-bg" onClick={closeAuth}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Log in or sign up" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={closeAuth} aria-label="Close"><Icon n="close" size={16} sw={2.4} /></button>
        <div className="am-intro">
          <span className="am-ic"><Icon n="bag" size={26} /></span>
          <h2>Log in to fill your pouch</h2>
          <p>{auth.pending ? 'Sign in or create a free account and we’ll add this to your pouch.' : 'Sign in or create a free account.'}</p>
        </div>
        <AuthForm key={auth.mode} initialMode={auth.mode} heading={false} />
      </div>
    </div>
  )
}
