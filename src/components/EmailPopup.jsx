import { useEffect, useState } from 'react'
import { Icon } from './Icons.jsx'

export default function EmailPopup() {
  const [show, setShow] = useState(false)
  const [done, setDone] = useState(false)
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
          <p>Join the Pintersty club for early access to drops, offers and events.</p>
          {done ? <p><b>Use code CUTE10 at checkout 💗</b></p> : <form className="stack" onSubmit={(e) => { e.preventDefault(); setDone(true) }}><input type="email" required placeholder="Your email" /><button className="btn block">Unlock my code</button></form>}
        </div>
      </div>
    </div>
  )
}
