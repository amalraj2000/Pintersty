import { useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import ProductPreview from '../ProductPreview.jsx'
import { AdmSelect, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, fdate, Stats } from '../ui.jsx'

const STATUS_OPTS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

function Stars({ rating = 5, size = 14 }) {
  return (
    <span className="rv-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Svg key={n} n={n <= rating ? 'starFill' : 'star'} size={size} className={n <= rating ? '' : 'dim'} />
      ))}
    </span>
  )
}

export default function Reviews() {
  const { reviews, setReviews, products, categories, notify } = useAdmin()
  const [form, setForm] = useState(null)
  const [preview, setPreview] = useState(null)
  const [formErr, setFormErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [statusBusyId, setStatusBusyId] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [delBusy, setDelBusy] = useState(false)

  const pthumb = (id, cls = 'rv-pimg') => {
    const pr = products.find((x) => x.id === Number(id))
    const src = pr?.image || (Array.isArray(pr?.images) && pr.images[0]) || ''
    const nm = pr?.name || ''
    return src ? <img className={cls} src={src} alt={nm} title={nm} loading="lazy" /> : id ? <span className={`${cls} rv-pimg-none`} title={nm}>{nm.charAt(0)}</span> : null
  }
  const pname = (id) => products.find((p) => p.id === Number(id))?.name || `Product #${id}`

  const stats = useMemo(() => {
    const total = reviews.length
    const approved = reviews.filter((r) => r.status === 'approved').length
    const pending = reviews.filter((r) => r.status === 'pending').length
    const avg = total ? (reviews.reduce((a, r) => a + Number(r.rating || 0), 0) / total).toFixed(1) : '—'
    return { total, approved, pending, avg }
  }, [reviews])

  const catLabel = (slug) => categories.find((c) => c.slug === slug)?.name || slug
  const productOpts = useMemo(
    () => products.map((p) => ({ value: String(p.id), label: p.name, hint: catLabel(p.category) })),
    [products, categories]
  )

  const openCreate = () => {
    setFormErr({})
    setForm({
      productId: products[0]?.id ? String(products[0].id) : '',
      name: '',
      rating: 5,
      text: '',
      status: 'approved',
      date: new Date().toISOString().slice(0, 10),
    })
  }

  const openEdit = (r) => {
    setFormErr({})
    setForm({
      id: r.id,
      productId: String(r.productId),
      name: r.name || '',
      rating: Number(r.rating) || 5,
      text: r.text || '',
      status: r.status || 'pending',
      date: r.date ? new Date(r.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
    })
  }

  const updateStatus = async (r, status) => {
    if (statusBusyId === r.id) return
    setStatusBusyId(r.id)
    const err = await setReviews(reviews.map((x) => (x.id === r.id ? { ...x, status } : x)))
    setStatusBusyId(null)
    if (!err) notify(`Review marked ${status}`)
  }

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const errs = {}
    if (!form.productId) errs.productId = 'Select a product.'
    if (!String(form.name || '').trim()) errs.name = 'Customer name is required.'
    if (!String(form.text || '').trim()) errs.text = 'Review text is required.'
    setFormErr(errs)
    if (Object.keys(errs).length) return

    setBusy(true)
    const isoDate = form.date ? new Date(`${form.date}T12:00:00.000Z`).toISOString() : new Date().toISOString()
    const payload = {
      id: form.id || Date.now(),
      productId: Number(form.productId),
      name: String(form.name).trim(),
      rating: Math.min(5, Math.max(1, Number(form.rating) || 5)),
      text: String(form.text).trim(),
      status: form.status,
      date: isoDate,
    }
    const next = form.id
      ? reviews.map((x) => (x.id === form.id ? payload : x))
      : [payload, ...reviews]
    const err = await setReviews(next)
    setBusy(false)
    if (!err) {
      notify(form.id ? 'Review updated' : 'Review added')
      setForm(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting || delBusy) return
    setDelBusy(true)
    const err = await setReviews(reviews.filter((x) => x.id !== deleting.id))
    setDelBusy(false)
    if (!err) {
      notify('Review deleted')
      setDeleting(null)
    }
  }

  const rows = useMemo(
    () => [...reviews].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [reviews]
  )

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Reviews</h1>
          <p>Add, edit, approve, reject, or delete customer reviews. Approved reviews show live on product pages.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={openCreate}>
            <Svg n="plus" size={15} /> Add review
          </button>
        </div>
      </div>

      <Stats label="Reviews summary" items={[
        { label: 'Total reviews', value: stats.total, sub: 'All submissions' },
        { label: 'Approved', value: stats.approved, sub: 'Visible on store' },
        { label: 'Pending', value: stats.pending, sub: 'Needs moderation' },
        { label: 'Average rating', value: stats.avg, sub: 'Out of 5.0' },
      ]} />

      <div className="fit-table">
      <DataTable
        rows={rows}
        pageSize={8}
        searchText={(r) => `${r.name} ${r.text} ${pname(r.productId)}`}
        filters={[
          { key: 'st', label: 'All statuses', options: STATUS_OPTS, get: (r) => r.status },
          {
            key: 'rt',
            label: 'All ratings',
            options: ['5', '4', '3', '2', '1'].map((n) => ({ value: n, label: `${n} star${n === '1' ? '' : 's'}` })),
            get: (r) => r.rating,
          },
        ]}
        empty="No reviews yet. Click Add review to create your first one."
        columns={[
          { key: 'p', label: 'Product', render: (r) => {
            const pr = products.find((x) => x.id === Number(r.productId))
            const src = pr?.image || (Array.isArray(pr?.images) && pr.images[0]) || ''
            const nm = pname(r.productId)
            const pic = src
              ? <img className="rv-pimg" src={src} alt={nm} title={nm} loading="lazy" />
              : <span className="rv-pimg rv-pimg-none" title={nm}>{nm.charAt(0)}</span>
            return pr ? <button type="button" className="pv-link" onClick={() => setPreview(pr)} aria-label={`Preview ${nm}`}>{pic}</button> : pic
          } },
          { key: 'n', label: 'Customer', render: (r) => r.name },
          { key: 'r', label: 'Rating', render: (r) => <Stars rating={r.rating} /> },
          { key: 't', label: 'Review', cls: 'rv-text', render: (r) => r.text },
          { key: 'd', label: 'Date', render: (r) => <span className="adm-num">{fdate(r.date)}</span> },
          {
            key: 's',
            label: 'Status',
            render: (r) => {
              const st = r.status || 'pending'
              return (
                <span className={`rv-status-txt ${st}`}>
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </span>
              )
            },
          },
          {
            key: 'a',
            label: 'Actions',
            render: (r) => (
              <div className="acts">
                {r.status !== 'approved' && (
                  <IconBtn title="Approve review" busy={statusBusyId === r.id} onClick={() => updateStatus(r, 'approved')}>
                    <Svg n="check" size={15} />
                  </IconBtn>
                )}
                {r.status !== 'rejected' && (
                  <IconBtn title="Reject review" busy={statusBusyId === r.id} onClick={() => updateStatus(r, 'rejected')}>
                    <Svg n="ban" size={15} />
                  </IconBtn>
                )}
                <IconBtn title="Edit review" onClick={() => openEdit(r)}>
                  <Svg n="edit" size={15} />
                </IconBtn>
                <IconBtn danger title="Delete review" onClick={() => setDeleting(r)}>
                  <Svg n="trash" size={15} />
                </IconBtn>
              </div>
            ),
          },
        ]}
      />
      </div>

      {preview && <ProductPreview product={preview} reviews={reviews} onClose={() => setPreview(null)} />}

      {form && (
        <Modal title={form.id ? 'Edit review' : 'Add review'} wide onClose={() => !busy && setForm(null)}>
          <form className="aform" onSubmit={save} noValidate>
            <Field label="Product" span error={formErr.productId}>
              <div className="rv-pick">
              {pthumb(form.productId, 'rv-pimg rv-pimg-lg')}
              <AdmSelect
                fullWidth
                searchable
                placeholder="Select a product…"
                value={form.productId}
                onChange={(val) => {
                  setFormErr((x) => ({ ...x, productId: '' }))
                  setForm({ ...form, productId: val })
                }}
                options={productOpts}
              />
              </div>
            </Field>

            <Field label="Customer name" error={formErr.name}>
              <input
                value={form.name}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, name: '' }))
                  setForm({ ...form, name: e.target.value })
                }}
                placeholder="e.g. Aarya S."
                required
              />
            </Field>

            <Field label="Review date">
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </Field>

            <Field label="Rating">
              <div className="rv-star-pick" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={form.rating === n}
                    aria-label={`${n} star${n === 1 ? '' : 's'}`}
                    className={`rv-star-btn${n <= form.rating ? ' on' : ''}`}
                    onClick={() => setForm({ ...form, rating: n })}
                  >
                    <Svg n={n <= form.rating ? 'starFill' : 'star'} size={18} />
                  </button>
                ))}
                <span className="rv-star-lbl">{form.rating} / 5</span>
              </div>
            </Field>

            <Field label="Status">
              <AdmSelect
                fullWidth
                value={form.status}
                onChange={(val) => setForm({ ...form, status: val })}
                options={STATUS_OPTS}
              />
            </Field>

            <Field label="Review text" span error={formErr.text}>
              <textarea
                rows={4}
                value={form.text}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, text: '' }))
                  setForm({ ...form, text: e.target.value })
                }}
                placeholder="Share the customer's feedback…"
                required
              />
            </Field>

            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy}>
                {busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : form.id ? 'Save changes' : 'Add review'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal
          title="Delete review"
          message={`Delete the review by “${deleting.name}” for ${pname(deleting.productId)}? This cannot be undone.`}
          confirmLabel="Delete review"
          busy={delBusy}
          onCancel={() => !delBusy && setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
