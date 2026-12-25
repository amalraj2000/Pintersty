import { useEffect, useState } from 'react'
import { useStore } from '../context/Store.jsx'
import { Icon } from './Icons.jsx'
import AuthForm from './AuthForm.jsx'

// Shown when a visitor taps "Add to Cart" without being logged in.
export default function AuthModal() {
  const { auth, closeAuth } = useStore()
  const [nudge, setNudge] = useState(0) // a click outside the popup does not close it: it makes the X button wiggle instead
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
    <div className="modal auth-modal-bg" onClick={() => setNudge((n) => n + 1)}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Log in or sign up" onClick={(e) => e.stopPropagation()}>
        <button key={nudge} className={`modal-x${nudge ? ' nudge' : ''}`} onClick={closeAuth} aria-label="Close"><Icon n="close" size={16} sw={2.4} /></button>
        <div className="am-intro">
          <img className="am-logo" src="/logo-pink.png" alt="Pinterstey" draggable="false" />
          {auth.pending?.checkout && <p>Log in or sign up to place your order. Your cart is saved.</p>}
          {auth.pending?.id != null && <p>Log in or sign up and we’ll add this to your cart.</p>}
        </div>
        <AuthForm key={auth.mode} initialMode={auth.mode} heading={false} />
      </div>
    </div>
  )
}
