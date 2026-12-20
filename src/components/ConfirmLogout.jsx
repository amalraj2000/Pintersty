import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// Small "Log out?" confirmation shared by the storefront and the admin panel.
export default function ConfirmLogout({ open, onCancel, onConfirm, what = 'account' }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onCancel()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onCancel])
  if (!open) return null
  return createPortal(
    <div className="lo-back" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="lo-box" role="alertdialog" aria-modal="true" aria-labelledby="lo-t">
        <h3 id="lo-t">Log out?</h3>
        <p>{what === 'admin' ? "You'll need to sign in again to manage the store." : "You'll need to sign in again to view your orders and wishlist."}</p>
        <div className="lo-act">
          <button type="button" className="lo-no" autoFocus onClick={onCancel}>Cancel</button>
          <button type="button" className="lo-yes" onClick={onConfirm}>Log out</button>
        </div>
      </div>
    </div>,
    document.body
  )
}
