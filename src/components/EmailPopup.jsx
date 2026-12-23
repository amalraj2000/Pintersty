import { useEffect, useState } from 'react'
import { Icon } from './Icons.jsx'
import { api } from '../api.js'

export default function EmailPopup() {
  const [show, setShow] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (localStorage.getItem('pt_popup')) return
    const t = setTimeout(() => setShow(true), 7000)
    return () => clearTimeout(t)
  }, [])
  const close = () => { setShow(false); localStorage.setItem('pt_popup', '1') }
  if (!show) return null
  return (
    <div className="modal" onClick={close}>
      <div className="modal-box popup" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={close} aria-label="Close">✕</button>
        <div className="popup-art"><Icon n="gift" size={72} sw={1.4} /></div>
        <div className="qv-info">
          <h3>Get 10% off your first order</h3>
          <p>Join the Pinterstey club for early access to drops, offers and events.</p>
          {done ? <p><b>Use code CUTE10 at checkout 💗</b></p> : <form className="stack" onSubmit={async (e) => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); try { await api('/api/subscribe', { method: 'POST', body: { email, source: 'popup' } }); setDone(true) } catch (x) { setErr(x.message) } }}><input type="email" name="email" required placeholder="Your email" />{err && <small role="alert" style={{ color: '#c0183f' }}>{err}</small>}<button className="btn block">Unlock my code</button></form>}
        </div>
      </div>
    </div>
  )
}
