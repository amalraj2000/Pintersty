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

// the public client id is remembered in memory (and for the browser session), so the button shows immediately the next time the login form opens
let cfgP
let cachedId = ''
try { cachedId = sessionStorage.getItem('pt_gid') || '' } catch { /* private mode */ }
const cfg = () => cfgP ||= api('/api/customer/google-config').then((r) => { const id = r.clientId || ''; try { sessionStorage.setItem('pt_gid', id) } catch { /* ignore */ } return id }).catch((e) => { cfgP = null; throw e })

// called once when the site loads (logged-out visitors only): downloads Google's script and the client id in the background, so the login popup has nothing left to wait for
export const warmGoogle = () => { loadGsi().catch(() => {}); cfg().catch(() => {}) }

// Google draws its button at a fixed 40px height; on phones we enlarge it so it is easier to see and tap (desktop stays normal size)
const scaleNow = () => (typeof window !== 'undefined' && window.matchMedia?.('(max-width:767px)').matches ? 1.15 : 1)

export default function GoogleButton({ onLogin, onError, onAvailable }) {
  const box = useRef(null), wrap = useRef(null)
  const [SCALE, setScale] = useState(scaleNow)
  useEffect(() => { const f = () => setScale(scaleNow()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const [clientId, setClientId] = useState(cachedId)
  useEffect(() => {
    loadGsi().catch(() => {}) // start downloading Google's script right away, in parallel with the config request (was one after the other)
    if (cachedId) onAvailable?.(true)
    cfg().then((id) => { setClientId(id); onAvailable?.(!!id) }).catch(() => { if (!cachedId) onAvailable?.(false) })
  }, [])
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
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.max(180, Math.min(400, Math.floor(((wrap.current?.parentElement?.clientWidth || wrap.current?.clientWidth || 300) - 24) / SCALE))) })
    }).catch(() => {})
    return () => { dead = true }
  }, [clientId, SCALE])
  if (!clientId) return null
  return <><div ref={wrap} style={{ width: '100%', minWidth: 0, height: Math.round(40 * SCALE) + 4, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><div ref={box} style={{ width: 'fit-content', display: 'flex', justifyContent: 'center', transform: `scale(${SCALE})`, transformOrigin: 'center center' }} /></div><p className="muted" style={{ textAlign: 'center', margin: '10px 0' }}>or use email</p></>
}
