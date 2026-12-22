import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMS, useAdmin } from '../adminStore.jsx'
import { Field, Svg, fdate } from '../ui.jsx'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function scorePassword(pw = '') {
  if (!pw) return { score: 0, label: '' }
  let s = 0
  if (pw.length >= 6) s++
  if (pw.length >= 10) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  return { score: Math.min(4, Math.max(1, s)), label: labels[Math.min(4, Math.max(1, s))] }
}

function squarePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) return reject(new Error('Please choose an image.'))
    const r = new FileReader()
    r.onerror = () => reject(new Error('Could not read that photo.'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Could not open that photo.'))
      im.onload = () => {
        const S = 256, side = Math.min(im.width, im.height)
        const c = document.createElement('canvas'); c.width = c.height = S
        c.getContext('2d').drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, S, S)
        let out = c.toDataURL('image/webp', 0.8)
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.8)
        resolve(out)
      }
      im.src = r.result
    }
    r.readAsDataURL(file)
  })
}

function AdminPhoto() {
  const { me, savePhoto, notify } = useAdmin()
  const [busy, setBusy] = useState(false)
  const pick = async (file) => {
    if (!file) return
    setBusy(true)
    try { await savePhoto(await squarePhoto(file)) } catch (x) { notify?.(x.message || 'Could not save the photo.') }
    setBusy(false)
  }
  return (
    <div className="adm-photo">
      <label className={`adm-photo-av${busy ? ' busy' : ''}`} title="Change photo">
        {me.photo ? <img src={me.photo} alt="Your profile photo" /> : <span>{(me.name || '?')[0].toUpperCase()}</span>}
        <i className="adm-photo-cam" aria-hidden="true"><Svg n="edit" size={13} /></i>
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {me.photo && !busy && <button type="button" className="adm-photo-rm" onClick={() => savePhoto('')}>Remove photo</button>}
    </div>
  )
}

export default function Profile() {
  const { me, saveProfile, changePassword, logout, notify } = useAdmin()
  const [f, setF] = useState({ name: me.name || '', email: me.email || '', phone: me.phone || '' })
  const [fErr, setFErr] = useState({})
  const [busyP, setBusyP] = useState(false)

  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [pwErr, setPwErr] = useState({})
  const [show, setShow] = useState({ cur: false, next: false, again: false })
  const [busyPw, setBusyPw] = useState(false)

  useEffect(() => {
    setF({ name: me.name || '', email: me.email || '', phone: me.phone || '' })
  }, [me.name, me.email, me.phone])

  const dirtyProfile = useMemo(
    () =>
      f.name.trim() !== (me.name || '').trim() ||
      f.email.trim().toLowerCase() !== (me.email || '').trim().toLowerCase() ||
      f.phone.trim() !== (me.phone || '').trim(),
    [f, me]
  )

  const pwStrength = useMemo(() => scorePassword(pw.next), [pw.next])
  const pwLenOk = pw.next.length >= 6
  const pwMatchOk = pw.again.length > 0 && pw.next === pw.again
  const pwDiffOk = pw.next.length > 0 && pw.next !== pw.cur

  const accessList = useMemo(() => {
    if (['super', 'developer'].includes(me.role)) return PERMS.map(([, label]) => label)
    return (me.perms || []).map((k) => PERMS.find(([id]) => id === k)?.[1] || k)
  }, [me])

  const saveP = async (e) => {
    e.preventDefault()
    if (busyP) return
    const errs = {}
    if (!f.name.trim()) errs.name = 'Full name is required.'
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email address.'
    setFErr(errs)
    if (Object.keys(errs).length) return

    setBusyP(true)
    const err = await saveProfile({
      name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      phone: f.phone.trim(),
    })
    setBusyP(false)
    if (err && /email/i.test(err)) setFErr({ email: err })
  }

  const resetP = () => {
    setF({ name: me.name || '', email: me.email || '', phone: me.phone || '' })
    setFErr({})
  }

  const savePw = async (e) => {
    e.preventDefault()
    if (busyPw) return
    const errs = {}
    if (!pw.cur) errs.cur = 'Enter your current password.'
    if (pw.next.length < 6) errs.next = 'New password must be at least 6 characters.'
    if (pw.next !== pw.again) errs.again = 'Passwords do not match.'
    setPwErr(errs)
    if (Object.keys(errs).length) {
      if (errs.next) notify(errs.next, 'error')
      else if (errs.again) notify(errs.again, 'error')
      return
    }

    setBusyPw(true)
    const err = await changePassword(pw.cur, pw.next)
    setBusyPw(false)
    if (!err) {
      setPw({ cur: '', next: '', again: '' })
      setShow({ cur: false, next: false, again: false })
      setPwErr({})
    } else if (/current/i.test(err)) {
      setPwErr({ cur: err })
    }
  }

  const toggleShow = (k) => setShow((cur) => ({ ...cur, [k]: !cur[k] }))

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>My profile</h1>
          <p>Update your personal details, review your access permissions, and manage your password.</p>
        </div>
      </div>

      <div className="pf-layout">
        <aside className="pf-summary" aria-label="Account summary">
          <div className="pf-summary-top">
            <AdminPhoto />
            <h2>{me.name}</h2>
            <p>{me.email}</p>
            <div className="pf-role-line">
              <span className={`tm-role-txt${['super', 'developer'].includes(me.role) ? ' super' : ''}`}>
                {me.role === 'developer' ? 'Developer' : ['super', 'developer'].includes(me.role) ? 'Super admin' : 'Sub admin'}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`tm-status-txt${me.status === 'disabled' ? ' disabled' : ''}`}>
                {me.status === 'active' ? 'Active' : 'Disabled'}
              </span>
            </div>
          </div>

          <div className="pf-summary-body">
            <dl className="pf-info-list">
              <div className="pf-info-row">
                <dt>Phone</dt>
                <dd>{me.phone || 'Not added'}</dd>
              </div>
              <div className="pf-info-row">
                <dt>Member since</dt>
                <dd>{fdate(me.created)}</dd>
              </div>
              <div className="pf-info-row">
                <dt>Access scope</dt>
                <dd>{['super', 'developer'].includes(me.role) ? 'All sections' : `${accessList.length} of ${PERMS.length}`}</dd>
              </div>
            </dl>

            <div className="pf-perms">
              <small>Assigned permissions</small>
              {accessList.length ? (
                <ul>
                  {accessList.map((label) => (
                    <li key={label}>
                      <Svg n="check" size={14} sw={2.3} />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="muted" style={{ fontSize: 13 }}>No modules assigned yet.</span>
              )}
            </div>
          </div>

          <div className="pf-summary-foot">
            {['super', 'developer'].includes(me.role) && (
              <Link to="/admin/admins" className="abtn ghost" style={{ width: '100%' }}>
                <Svg n="users" size={15} /> Manage team access
              </Link>
            )}
            <button type="button" className="abtn ghost" style={{ width: '100%' }} onClick={logout}>
              <Svg n="logout" size={15} /> Log out
            </button>
          </div>
        </aside>

        <div className="pf-main">
          <form className="panel" onSubmit={saveP} noValidate>
            <div className="panel-head">
              <div>
                <h2>Personal details</h2>
                <p>Keep your name, contact email, and phone number up to date.</p>
              </div>
            </div>

            <div className="set-fields">
              <div className={`af span${fErr.name ? ' err' : ''}`}>
                <span>Full name</span>
                <input
                  value={f.name}
                  onChange={(e) => {
                    setFErr((x) => ({ ...x, name: '' }))
                    setF({ ...f, name: e.target.value })
                  }}
                  placeholder="Your full name"
                  required
                />
                {fErr.name && <span className="ferr">{fErr.name}</span>}
              </div>

              <div className={`af${fErr.email ? ' err' : ''}`}>
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={f.email}
                  onChange={(e) => {
                    setFErr((x) => ({ ...x, email: '' }))
                    setF({ ...f, email: e.target.value })
                  }}
                  placeholder="you@example.com"
                  required
                />
                {fErr.email && <span className="ferr">{fErr.email}</span>}
              </div>

              <Field label="Phone number" hint="Optional contact number">
                <input
                  type="tel"
                  autoComplete="tel"
                  value={f.phone}
                  onChange={(e) => setF({ ...f, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </Field>
            </div>

            <div className="aform-act" style={{ marginTop: 18 }}>
              {dirtyProfile && (
                <button type="button" className="abtn ghost big" disabled={busyP} onClick={resetP}>
                  Reset
                </button>
              )}
              <button type="submit" className="abtn big" aria-busy={busyP} disabled={busyP || !dirtyProfile}>
                {busyP ? (
                  <>
                    <span className="btn-spin" aria-hidden="true" /> Saving…
                  </>
                ) : (
                  'Save details'
                )}
              </button>
            </div>
          </form>

          <form className="panel" onSubmit={savePw} noValidate>
            <div className="panel-head">
              <div>
                <h2>Security & password</h2>
                <p>Use a strong password that you do not reuse on other websites.</p>
              </div>
              <Svg n="shield" size={20} className="muted" />
            </div>

            <div className="set-fields">
              <div className={`af span${pwErr.cur ? ' err' : ''}`}>
                <span>Current password</span>
                <div className="pw-wrap">
                  <input
                    type={show.cur ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={pw.cur}
                    onChange={(e) => {
                      setPwErr((x) => ({ ...x, cur: '' }))
                      setPw({ ...pw, cur: e.target.value })
                    }}
                    placeholder="Enter your current password"
                    required
                  />
                  <button type="button" className="pw-eye" onClick={() => toggleShow('cur')}>
                    {show.cur ? 'Hide' : 'Show'}
                  </button>
                </div>
                {pwErr.cur && <span className="ferr">{pwErr.cur}</span>}
              </div>

              <div className={`af${pwErr.next ? ' err' : ''}`}>
                <span>New password</span>
                <div className="pw-wrap">
                  <input
                    type={show.next ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={pw.next}
                    onChange={(e) => {
                      setPwErr((x) => ({ ...x, next: '' }))
                      setPw({ ...pw, next: e.target.value })
                    }}
                    placeholder="At least 6 characters"
                    required
                  />
                  <button type="button" className="pw-eye" onClick={() => toggleShow('next')}>
                    {show.next ? 'Hide' : 'Show'}
                  </button>
                </div>
                {pwErr.next && <span className="ferr">{pwErr.next}</span>}
              </div>

              <div className={`af${pwErr.again ? ' err' : ''}`}>
                <span>Confirm new password</span>
                <div className="pw-wrap">
                  <input
                    type={show.again ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={pw.again}
                    onChange={(e) => {
                      setPwErr((x) => ({ ...x, again: '' }))
                      setPw({ ...pw, again: e.target.value })
                    }}
                    placeholder="Re-enter new password"
                    required
                  />
                  <button type="button" className="pw-eye" onClick={() => toggleShow('again')}>
                    {show.again ? 'Hide' : 'Show'}
                  </button>
                </div>
                {pwErr.again && <span className="ferr">{pwErr.again}</span>}
              </div>

              {(pw.next || pw.again) && (
                <div className="span pw-strength">
                  <div className={`pw-meter s${pwStrength.score}`} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="pw-strength-meta">
                    <span>Password strength: <strong>{pwStrength.label || '—'}</strong></span>
                  </div>
                  <ul className="pw-checklist">
                    <li className={pwLenOk ? 'ok' : ''}>
                      <Svg n="check" size={13} sw={2.4} /> 6+ characters
                    </li>
                    <li className={pwMatchOk ? 'ok' : ''}>
                      <Svg n="check" size={13} sw={2.4} /> Passwords match
                    </li>
                    {pw.cur && (
                      <li className={pwDiffOk ? 'ok' : ''}>
                        <Svg n="check" size={13} sw={2.4} /> Different from current
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div className="aform-act" style={{ marginTop: 18 }}>
              <button type="submit" className="abtn big" aria-busy={busyPw} disabled={busyPw || !pw.cur || !pw.next || !pw.again}>
                {busyPw ? (
                  <>
                    <span className="btn-spin" aria-hidden="true" /> Updating…
                  </>
                ) : (
                  'Update password'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
