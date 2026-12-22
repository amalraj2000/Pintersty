import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'

// "Continue with Google" via Google Identity Services. Renders nothing until GOOGLE_CLIENT_ID is set on the server.
let gsi
const loadGsi = () => gsi ||= new Promise((ok, no) => {
  if (window.google?.accounts?.id) return ok()
  const s = document.createElement('script')
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { gsi = null; no(new Error('load')) }
  document.head.appendChild(s)
})

export default function GoogleButton({ onLogin, onError, onAvailable }) {
  const box = useRef(null)
  const [clientId, setClientId] = useState('')
  useEffect(() => { api('/api/customer/google-config').then((r) => { setClientId(r.clientId || ''); onAvailable?.(!!r.clientId) }).catch(() => onAvailable?.(false)) }, [])
  useEffect(() => {
    if (!clientId) return
    let dead = false
    loadGsi().then(() => {
      if (dead || !box.current) return
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try { onLogin(await api('/api/customer/google', { method: 'POST', body: { credential } })) } catch (e) { onError?.(e.message || 'Google sign-in failed.') }
        },
      })
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.max(200, Math.min(360, Math.floor(box.current.clientWidth || 280))) })
    }).catch(() => {})
    return () => { dead = true }
  }, [clientId])
  if (!clientId) return null
  return <><div ref={box} style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflow: 'hidden', display: 'flex', justifyContent: 'center', minHeight: 44, boxSizing: 'border-box' }} /><p className="muted" style={{ textAlign: 'center', margin: '10px 0' }}>or use email</p></>
}
