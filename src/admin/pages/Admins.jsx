import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMS, useAdmin } from '../adminStore.jsx'
import { AdmSelect, ConfirmModal, Field, IconBtn, Modal, Pager, Svg, Switch, fdate, Stats } from '../ui.jsx'

const PERM_DESC = {
  orders: 'View, update statuses, tracking numbers, and manage customer orders.',
  products: 'Add, edit, price, upload photos, and publish or hide products.',
  categories: 'Create, organize, and manage storefront collections.',
  reviews: 'Approve, reject, or delete submitted customer reviews.',
  settings: 'Edit store info, upload hero banners, shipping, and social links.',
}

const blank = { name: '', email: '', phone: '', password: '', perms: ['orders'], status: 'active' }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function generatePassword(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%'
  const arr = new Uint32Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr)
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 1e9)
  }
  return Array.from(arr, (n) => chars[n % chars.length]).join('')
}

export default function Admins() {
  const { admins, me, saveAdmin, deleteAdmin, notify } = useAdmin()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [form, setForm] = useState(null)
  const [formErr, setFormErr] = useState({})
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [togglingId, setTogglingId] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const stats = useMemo(() => {
    const total = admins.length
    const supers = admins.filter((a) => a.role === 'super' || a.role === 'developer').length
    const subs = total - supers
    const active = admins.filter((a) => a.status === 'active').length
    return { total, supers, subs, active }
  }, [admins])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...admins].sort((a, b) => b.id - a.id).filter((a) => {
      if (roleFilter !== 'all' && a.role !== roleFilter) return false
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      if (!q) return true
      return `${a.name} ${a.email} ${a.phone || ''}`.toLowerCase().includes(q)
    })
  }, [admins, query, roleFilter, statusFilter])

  const PAGE = 10
  const [pg, setPg] = useState(0)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(pg, pages - 1)
  const shown = filtered.slice(cur * PAGE, cur * PAGE + PAGE)

  const accessSummary = (a) => {
    if (a.role === 'super' || a.role === 'developer') return 'Full workspace access'
    if (!a.perms?.length) return 'No sections assigned'
    return a.perms.map((p) => PERMS.find(([k]) => k === p)?.[1] || p).join(' · ')
  }

  const openCreate = () => {
    setFormErr({})
    setShowPw(true)
    setForm({ ...blank, perms: ['orders'] })
  }

  const openEdit = (a) => {
    setFormErr({})
    setShowPw(false)
    setForm({
      id: a.id,
      name: a.name,
      email: a.email,
      phone: a.phone || '',
      password: '',
      perms: Array.isArray(a.perms) ? [...a.perms] : [],
      status: a.status || 'active',
    })
  }

  const togglePerm = (key) => {
    setForm((cur) => ({
      ...cur,
      perms: cur.perms.includes(key) ? cur.perms.filter((k) => k !== key) : [...cur.perms, key],
    }))
  }

  const validate = () => {
    const errs = {}
    if (!String(form.name || '').trim()) errs.name = 'Full name is required.'
    if (!EMAIL_RE.test(String(form.email || '').trim())) errs.email = 'Enter a valid email address.'
    if (!form.id && String(form.password || '').length < 6) {
      errs.password = 'Password must be at least 6 characters.'
    } else if (form.id && form.password && form.password.length < 6) {
      errs.password = 'New password must be at least 6 characters.'
    }
    setFormErr(errs)
    return Object.keys(errs).length === 0
  }

  const save = async (e) => {
    e.preventDefault()
    if (busy || !validate()) return
    setBusy(true)
    const payload = {
      ...(form.id ? { id: form.id } : {}),
      name: String(form.name).trim(),
      email: String(form.email).trim().toLowerCase(),
      phone: String(form.phone || '').trim(),
      perms: form.perms,
      status: form.status,
      ...(form.password ? { password: form.password } : {}),
    }
    const err = await saveAdmin(payload)
    setBusy(false)
    if (!err) {
      notify(form.id ? 'Team member updated' : 'Sub admin added')
      setForm(null)
    }
  }

  const toggleStatus = async (a) => {
    if (togglingId === a.id) return
    setTogglingId(a.id)
    const next = a.status === 'active' ? 'disabled' : 'active'
    const err = await saveAdmin({ id: a.id, status: next })
    setTogglingId(null)
    if (!err) notify(`${a.name} is now ${next}.`)
  }

  const confirmDelete = async () => {
    if (!deleting || busy) return
    setBusy(true)
    const err = await deleteAdmin(deleting.id)
    setBusy(false)
    if (!err) {
      notify(`${deleting.name} removed from team access.`)
      setDeleting(null)
    }
  }

  const hasFilters = query.trim() !== '' || roleFilter !== 'all' || statusFilter !== 'all'

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Team access</h1>
          <p>Invite sub-admins, control section permissions, and manage active accounts.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={openCreate}>
            <Svg n="plus" size={15} /> Add sub admin
          </button>
        </div>
      </div>

      <Stats label="Team summary" items={[
        { label: 'Total members', value: stats.total, sub: 'Admin accounts' },
        { label: 'Super admins', value: stats.supers, sub: 'Full access' },
        { label: 'Sub admins', value: stats.subs, sub: 'Role-scoped' },
        { label: 'Active accounts', value: stats.active, sub: <>{stats.total - stats.active} disabled</> },
      ]} />

      <div className="tm-toolbar">
        <div className="tm-search">
          <Svg n="search" size={15} />
          <input
            type="search"
            aria-label="Search team members"
            placeholder="Search by name, email, or phone…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPg(0) }}
          />
        </div>
        <div className="tm-filters">
          <div className="seg-tabs" role="tablist" aria-label="Filter by role">
            {[
              ['all', 'All'],
              ['super', 'Super'],
              ['sub', 'Sub'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={roleFilter === val}
                className={roleFilter === val ? 'active' : ''}
                onClick={() => { setRoleFilter(val); setPg(0) }}
              >
                {lbl}
              </button>
            ))}
          </div>
          <AdmSelect
            compact
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPg(0) }}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'active', label: 'Active' },
              { value: 'disabled', label: 'Disabled' },
            ]}
          />
        </div>
      </div>

      <div className="tm-table-card">
        {!filtered.length ? (
          <div className="tm-empty">
            <span className="tm-empty-ico">
              <Svg n="users" size={22} />
            </span>
            <h3>{hasFilters ? 'No matching team members' : 'No team members yet'}</h3>
            <p>
              {hasFilters
                ? 'Try clearing your search or adjusting the role and status filters.'
                : 'Add a sub-admin to delegate orders, products, categories, reviews, or site settings.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="abtn ghost"
                onClick={() => {
                  setQuery('')
                  setRoleFilter('all')
                  setStatusFilter('all')
                }}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="abtn" onClick={openCreate}>
                <Svg n="plus" size={14} /> Add first sub admin
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="tm-desktop-table table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Permissions</th>
                    <th>Added</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((a) => {
                    const isSelf = a.id === me.id
                    const isSuper = a.role === 'super' || a.role === 'developer'
                    return (
                      <tr key={a.id}>
                        <td>
                          <div className="who2">
                            <span className="av">{(a.name || '?')[0].toUpperCase()}</span>
                            <div className="cell2">
                              <b>
                                {a.name}
                                {isSelf && <span className="tm-you">(you)</span>}
                              </b>
                              <small>{a.email}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`tm-role-txt${isSuper ? ' super' : ''}`}>
                            {isSuper ? 'Super admin' : 'Sub admin'}
                          </span>
                        </td>
                        <td>
                          <div className="tm-access-txt">{accessSummary(a)}</div>
                        </td>
                        <td className="adm-num">{fdate(a.created)}</td>
                        <td>
                          {isSuper ? (
                            <span className="tm-status-txt">Active</span>
                          ) : (
                            <div className="stcell">
                              <Switch
                                on={a.status === 'active'}
                                disabled={togglingId === a.id}
                                onChange={() => toggleStatus(a)}
                                label={`Toggle ${a.name} status`}
                              />
                              <span className={`tm-status-txt${a.status === 'disabled' ? ' disabled' : ''}`}>
                                {a.status === 'active' ? 'Active' : 'Disabled'}
                              </span>
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {isSuper ? (
                            isSelf ? (
                              <Link to="/admin/profile" className="abtn ghost sm">
                                My profile
                              </Link>
                            ) : (
                              <span className="muted" style={{ fontSize: 12.5 }}>Protected</span>
                            )
                          ) : (
                            <div className="acts" style={{ justifyContent: 'flex-end' }}>
                              <IconBtn title={`Edit ${a.name}`} onClick={() => openEdit(a)}>
                                <Svg n="edit" size={15} />
                              </IconBtn>
                              <IconBtn danger title={`Remove ${a.name}`} onClick={() => setDeleting(a)}>
                                <Svg n="trash" size={15} />
                              </IconBtn>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="tm-mobile-list">
              {shown.map((a) => {
                const isSelf = a.id === me.id
                const isSuper = a.role === 'super' || a.role === 'developer'
                return (
                  <article className="tm-card" key={a.id}>
                    <div className="tm-card-top">
                      <div className="who2">
                        <span className="av">{(a.name || '?')[0].toUpperCase()}</span>
                        <div className="cell2">
                          <b>
                            {a.name}
                            {isSelf && <span className="tm-you">(you)</span>}
                          </b>
                          <small>{a.email}</small>
                        </div>
                      </div>
                      <span className={`tm-status-txt${a.status === 'disabled' ? ' disabled' : ''}`}>
                        {a.status === 'active' ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    <div className="tm-card-meta">
                      <div>
                        <span>Role</span>
                        <strong className={`tm-role-txt${isSuper ? ' super' : ''}`}>
                          {isSuper ? 'Super admin' : 'Sub admin'}
                        </strong>
                      </div>
                      <div>
                        <span>Added</span>
                        <span className="adm-num">{fdate(a.created)}</span>
                      </div>
                      <div>
                        <span>Access</span>
                        <span style={{ textAlign: 'right' }}>{accessSummary(a)}</span>
                      </div>
                    </div>

                    <div className="tm-card-foot">
                      {isSuper ? (
                        isSelf ? (
                          <Link to="/admin/profile" className="abtn ghost sm" style={{ width: '100%' }}>
                            Manage my profile
                          </Link>
                        ) : (
                          <span className="muted" style={{ fontSize: 12.5 }}>Super admin account</span>
                        )
                      ) : (
                        <>
                          <div className="stcell">
                            <Switch
                              on={a.status === 'active'}
                              disabled={togglingId === a.id}
                              onChange={() => toggleStatus(a)}
                              label={`Toggle ${a.name} status`}
                            />
                            <span style={{ fontSize: 12.5, color: 'var(--adm-muted)' }}>
                              {a.status === 'active' ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>
                          <div className="acts">
                            <button type="button" className="abtn ghost sm" onClick={() => openEdit(a)}>
                              <Svg n="edit" size={14} /> Edit
                            </button>
                            <IconBtn danger title={`Remove ${a.name}`} onClick={() => setDeleting(a)}>
                              <Svg n="trash" size={15} />
                            </IconBtn>
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
            {filtered.length > 0 && <Pager total={filtered.length} page={cur} pages={pages} pageSize={PAGE} onPage={setPg} />}
          </>
        )}
      </div>

      {form && (
        <Modal
          title={form.id ? 'Edit team member' : 'Add team member'}
          subtitle={form.id ? 'Update account details, password, or section access.' : 'Create a sub-admin login and choose what they can manage.'}
          wide
          flush
          onClose={() => !busy && setForm(null)}
        >
          <form className="tm-modal-form" onSubmit={save} noValidate>
            <div className="tm-modal-scroll">
              <div className="tm-preview" aria-label="Member preview">
                <span className="tm-preview-av" aria-hidden="true">
                  {(String(form.name || '').trim()[0] || '?').toUpperCase()}
                </span>
                <div className="tm-preview-info">
                  <strong>{String(form.name || '').trim() || 'New team member'}</strong>
                  <span>{String(form.email || '').trim() || 'member@pintersty.com'}</span>
                </div>
                <div className="tm-preview-meta">
                  <b className={form.status === 'disabled' ? 'disabled' : ''}>
                    {form.status === 'active' ? 'Active' : 'Disabled'}
                  </b>
                  <span>Sub admin · {form.perms.length}/{PERMS.length} sections</span>
                </div>
              </div>

              <section className="tm-form-sec" aria-labelledby="tm-sec-details">
                <div className="tm-sec-head">
                  <h3 id="tm-sec-details">Member details</h3>
                  <small>Used for sign-in and team identification</small>
                </div>
                <div className="tm-sec-grid">
                  <div className={`af span${formErr.name ? ' err' : ''}`}>
                    <span>Full name</span>
                    <input
                      autoFocus
                      value={form.name}
                      onChange={(e) => {
                        setFormErr((x) => ({ ...x, name: '' }))
                        setForm({ ...form, name: e.target.value })
                      }}
                      placeholder="e.g. Priya Sharma"
                      required
                    />
                    {formErr.name && <span className="ferr">{formErr.name}</span>}
                  </div>

                  <div className={`af${formErr.email ? ' err' : ''}`}>
                    <span>Email address</span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => {
                        setFormErr((x) => ({ ...x, email: '' }))
                        setForm({ ...form, email: e.target.value })
                      }}
                      placeholder="member@pintersty.com"
                      required
                    />
                    {formErr.email && <span className="ferr">{formErr.email}</span>}
                  </div>

                  <Field label="Phone number" hint="Optional">
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                    />
                  </Field>
                </div>
              </section>

              <section className="tm-form-sec" aria-labelledby="tm-sec-password">
                <div className="tm-sec-head">
                  <h3 id="tm-sec-password">{form.id ? 'Reset password' : 'Sign-in password'}</h3>
                  <small>{form.id ? 'Optional' : 'Minimum 6 characters'}</small>
                </div>
                <div className={`af${formErr.password ? ' err' : ''}`}>
                  <span>{form.id ? 'New password' : 'Temporary password'}</span>
                  <div className="pw-wrap">
                    <input
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => {
                        setFormErr((x) => ({ ...x, password: '' }))
                        setForm({ ...form, password: e.target.value })
                      }}
                      placeholder={form.id ? 'Leave blank to keep current password' : 'Enter or generate a password'}
                    />
                    <button type="button" className="pw-eye" onClick={() => setShowPw((v) => !v)}>
                      {showPw ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="pw-tools">
                    <small>{form.id ? 'Only enter a password if you want to replace the current one.' : 'Share this password securely with the team member.'}</small>
                    <div className="tm-pw-actions">
                      {form.password && (
                        <button
                          type="button"
                          className="tm-pw-btn"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(form.password)
                              notify('Password copied')
                            } catch {
                              notify('Could not copy password', 'error')
                            }
                          }}
                        >
                          <Svg n="copy" size={13} /> Copy
                        </button>
                      )}
                      <button
                        type="button"
                        className="tm-pw-btn"
                        onClick={() => {
                          setShowPw(true)
                          setFormErr((x) => ({ ...x, password: '' }))
                          setForm({ ...form, password: generatePassword(12) })
                        }}
                      >
                        <Svg n="reset" size={13} /> Generate
                      </button>
                    </div>
                  </div>
                  {formErr.password && <span className="ferr">{formErr.password}</span>}
                </div>
              </section>

              <section className="tm-form-sec" aria-labelledby="tm-sec-perms">
                <div className="tm-sec-head">
                  <h3 id="tm-sec-perms">Workspace permissions</h3>
                  <div className="perm-quick">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, perms: PERMS.map(([k]) => k) })}
                    >
                      Select all
                    </button>
                    <button type="button" onClick={() => setForm({ ...form, perms: [] })}>
                      Clear
                    </button>
                  </div>
                </div>
                <div className="tm-perm-grid">
                  {PERMS.map(([key, label]) => {
                    const checked = form.perms.includes(key)
                    return (
                      <label key={key} className={`tm-perm-card${checked ? ' on' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePerm(key)}
                        />
                        <span className="tm-perm-copy">
                          <b>{label}</b>
                          <small>{PERM_DESC[key]}</small>
                        </span>
                      </label>
                    )
                  })}
                </div>

                <div className="tm-status-row">
                  <div>
                    <strong>Account enabled</strong>
                    <small>Disabled members cannot sign in to the admin workspace.</small>
                  </div>
                  <Switch
                    on={form.status === 'active'}
                    onChange={(v) => setForm({ ...form, status: v ? 'active' : 'disabled' })}
                    label="Account enabled"
                  />
                </div>
              </section>
            </div>

            <footer className="tm-modal-foot">
              <span className="tm-foot-note">
                {form.perms.length === 0
                  ? 'No workspace sections selected'
                  : `${form.perms.length} of ${PERMS.length} sections enabled`}
              </span>
              <div className="tm-foot-btns">
                <button type="button" className="abtn ghost" disabled={busy} onClick={() => setForm(null)}>
                  Cancel
                </button>
                <button type="submit" className="abtn" aria-busy={busy} disabled={busy}>
                  {busy ? (
                    <>
                      <span className="btn-spin" aria-hidden="true" /> Saving…
                    </>
                  ) : form.id ? (
                    'Save changes'
                  ) : (
                    'Add member'
                  )}
                </button>
              </div>
            </footer>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal
          title="Remove team member"
          message={`Remove ${deleting.name} (${deleting.email}) from admin access? They will be signed out immediately.`}
          busy={busy}
          onCancel={() => !busy && setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
