import { useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { AdmSelect, Badge, ConfirmModal, DataTable, Field, IconBtn, ImageThumb, Modal, Svg, Switch } from '../ui.jsx'

const blank = { name: '', emoji: '', color: '#ffd6e8', image: '', subs: [], status: 'active' }
export const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function compressCategoryImg(file) {
  return new Promise((resolve, reject) => {
    if (!file.type?.startsWith('image/')) {
      reject(new Error('Please choose an image file.'))
      return
    }
    const r = new FileReader()
    r.onerror = () => reject(new Error('Could not read the image file.'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Could not decode the image file.'))
      im.onload = () => {
        const s = Math.min(1, 640 / Math.max(im.width, im.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(im.width * s))
        c.height = Math.max(1, Math.round(im.height * s))
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        let out = c.toDataURL('image/webp', 0.82)
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82)
        resolve(out)
      }
      im.src = r.result
    }
    r.readAsDataURL(file)
  })
}

export default function Categories() {
  const { categories, products, saveCategories, notify } = useAdmin()
  const [f, setF] = useState(null)
  const [subInput, setSubInput] = useState('')
  const [formErr, setFormErr] = useState({})
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [delBusy, setDelBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const count = (slug) => products.filter((p) => p.category === slug).length

  const stats = useMemo(() => {
    const total = categories.length
    const active = categories.filter((c) => c.status === 'active').length
    const inactive = total - active
    const slugs = new Set(categories.map((c) => c.slug))
    const assigned = products.filter((p) => slugs.has(p.category)).length
    return { total, active, inactive, products: assigned }
  }, [categories, products])

  const openCreate = () => {
    setFormErr({})
    setSubInput('')
    setF({ ...blank })
  }

  const openEdit = (c) => {
    setFormErr({})
    setSubInput('')
    setF({
      ...c,
      image: c.image || '',
      subs: Array.isArray(c.subs) ? [...c.subs] : [],
      status: c.status || 'active',
    })
  }

  const addSub = () => {
    const parts = subInput.split(',').map((s) => s.trim()).filter(Boolean)
    if (!parts.length) return
    setF((cur) => {
      const existing = new Set(cur.subs.map((x) => x.toLowerCase()))
      const added = parts.filter((p) => !existing.has(p.toLowerCase()))
      return { ...cur, subs: [...cur.subs, ...added] }
    })
    setSubInput('')
  }

  const removeSub = (name) => {
    setF((cur) => ({ ...cur, subs: cur.subs.filter((x) => x !== name) }))
  }

  const handleImage = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await compressCategoryImg(file)
      setF((cur) => ({ ...cur, image: url }))
      notify('Category cover uploaded. Save to apply.')
    } catch (e) {
      notify(e.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const toggle = async (c) => {
    const next = c.status === 'active' ? 'inactive' : 'active'
    const err = await saveCategories(categories.map((x) => (x.slug === c.slug ? { ...x, status: next } : x)))
    if (!err) notify(`${c.name} is now ${next}`)
  }

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const name = String(f.name || '').trim()
    const errs = {}
    if (!name) errs.name = 'Category name is required.'
    if (!f.slug) {
      const slug = slugify(name)
      if (!slug) errs.name = 'Enter a valid category name.'
      else if (categories.some((c) => c.slug === slug)) errs.name = 'A category with this name already exists.'
    }
    setFormErr(errs)
    if (Object.keys(errs).length) return

    // Include any pending typed sub-category text
    let subs = Array.isArray(f.subs) ? [...f.subs] : []
    if (subInput.trim()) {
      const existing = new Set(subs.map((x) => x.toLowerCase()))
      for (const part of subInput.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!existing.has(part.toLowerCase())) subs.push(part)
      }
    }

    setBusy(true)
    const entry = {
      ...f,
      name,
      subs,
      slug: f.slug || slugify(name),
    }
    const list = f.slug
      ? categories.map((c) => (c.slug === f.slug ? { ...c, ...entry } : c))
      : [...categories, entry]
    const err = await saveCategories(list)
    setBusy(false)
    if (!err) {
      notify(f.slug ? 'Category updated' : 'Category added')
      setF(null)
    }
  }

  const del = async () => {
    const c = deleting
    if (!c || delBusy) return
    if (count(c.slug)) {
      notify(`Move or delete its ${count(c.slug)} product(s) first.`, 'error')
      setDeleting(null)
      return
    }
    setDelBusy(true)
    const err = await saveCategories(categories.filter((x) => x.slug !== c.slug))
    setDelBusy(false)
    if (!err) {
      notify('Category deleted')
      setDeleting(null)
    }
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Categories</h1>
          <p>Organize storefront collections with photos, sub-categories, and visibility toggles. Hidden categories hide their products too.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={openCreate}>
            <Svg n="plus" size={15} /> Add category
          </button>
        </div>
      </div>

      <div className="meta-strip" aria-label="Categories summary">
        <div className="meta-cell">
          <small>Total categories</small>
          <strong>{stats.total}</strong>
          <span>Storefront groups</span>
        </div>
        <div className="meta-cell">
          <small>Active</small>
          <strong>{stats.active}</strong>
          <span>Visible to shoppers</span>
        </div>
        <div className="meta-cell">
          <small>Inactive</small>
          <strong>{stats.inactive}</strong>
          <span>Hidden from store</span>
        </div>
        <div className="meta-cell">
          <small>Products assigned</small>
          <strong>{stats.products}</strong>
          <span>Across categories</span>
        </div>
      </div>

      <DataTable
        rows={categories}
        pageSize={10}
        rowKey="slug"
        searchText={(c) => `${c.name} ${c.slug} ${(c.subs || []).join(' ')}`}
        filters={[
          {
            key: 'st',
            label: 'All statuses',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ],
            get: (c) => c.status,
          },
        ]}
        empty="No categories found."
        columns={[
          {
            key: 'icon',
            label: 'Cover',
            render: (c) =>
              c.image ? (
                <ImageThumb src={c.image} alt={c.name} />
              ) : (
                <span className="cat-ic" style={{ background: c.color }}>
                  {c.emoji || c.name?.[0] || '?'}
                </span>
              ),
          },
          {
            key: 'name',
            label: 'Category',
            render: (c) => (
              <div className="cell2">
                <b>{c.name}</b>
                <small>/{c.slug}</small>
              </div>
            ),
          },
          {
            key: 'subs',
            label: 'Sub-categories',
            render: (c) =>
              c.subs?.length ? (
                <div className="chips2">
                  {c.subs.slice(0, 3).map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                  {c.subs.length > 3 && <span>+{c.subs.length - 3}</span>}
                </div>
              ) : (
                <span className="muted">None</span>
              ),
          },
          {
            key: 'n',
            label: 'Products',
            render: (c) => <span className="adm-num">{count(c.slug)}</span>,
          },
          {
            key: 'status',
            label: 'Status',
            render: (c) => (
              <div className="stcell">
                <Switch on={c.status === 'active'} onChange={() => toggle(c)} label={`Toggle ${c.name} status`} />
                <Badge s={c.status}>{c.status === 'active' ? 'Active' : 'Inactive'}</Badge>
              </div>
            ),
          },
          {
            key: 'act',
            label: 'Actions',
            render: (c) => (
              <div className="acts">
                <IconBtn title={`Edit ${c.name}`} onClick={() => openEdit(c)}>
                  <Svg n="edit" size={15} />
                </IconBtn>
                <IconBtn danger title={`Delete ${c.name}`} onClick={() => setDeleting(c)}>
                  <Svg n="trash" size={15} />
                </IconBtn>
              </div>
            ),
          },
        ]}
      />

      {f && (
        <Modal title={f.slug ? 'Edit category' : 'Add category'} wide onClose={() => !busy && setF(null)}>
          <form className="aform" onSubmit={save} noValidate>
            <div className="span cat-preview-row">
              <div className="cat-preview-box" style={{ background: f.color }}>
                {f.image ? <img src={f.image} alt={f.name || 'Category preview'} /> : f.emoji || f.name?.[0] || 'C'}
              </div>
              <div className="cat-preview-meta">
                <strong>{f.name || 'Category name preview'}</strong>
                <small>/{f.slug || slugify(f.name || 'category-slug') || 'category-slug'}</small>
              </div>
              <div className="bn-drop-actions">
                <input
                  id="cat-cover-file"
                  type="file"
                  accept="image/*"
                  className="bn-file-input"
                  disabled={uploading}
                  onChange={(e) => {
                    handleImage(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
                <label htmlFor="cat-cover-file" className="abtn subtle sm" style={{ cursor: 'pointer' }}>
                  {uploading ? <span className="btn-spin" aria-hidden="true" /> : <Svg n="upload" size={14} />}
                  {uploading ? 'Uploading…' : 'Upload cover'}
                </label>
                {f.image && (
                  <button type="button" className="abtn ghost sm" onClick={() => setF({ ...f, image: '' })}>
                    Remove photo
                  </button>
                )}
              </div>
            </div>

            <Field label="Category name" span error={formErr.name}>
              <input
                value={f.name}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, name: '' }))
                  setF({ ...f, name: e.target.value })
                }}
                placeholder="e.g. Cute Stationery"
                required
              />
            </Field>

            <Field label="Tile emoji" hint="Shown if no cover photo is uploaded">
              <input
                value={f.emoji || ''}
                onChange={(e) => setF({ ...f, emoji: e.target.value })}
                placeholder="e.g. ✏️"
              />
            </Field>

            <Field label="Tile colour">
              <input type="color" value={f.color || '#ffd6e8'} onChange={(e) => setF({ ...f, color: e.target.value })} />
            </Field>

            <Field label="Status">
              <AdmSelect
                fullWidth
                value={f.status}
                onChange={(val) => setF({ ...f, status: val })}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
              />
            </Field>

            <Field label="Sub-categories" hint="Type one or more separated by commas, then press Enter or Add" span>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={subInput}
                  onChange={(e) => setSubInput(e.target.value)}
                  placeholder="Pens, Stickers, Diaries…"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSub()
                    }
                  }}
                />
                <button type="button" className="abtn ghost" onClick={addSub}>
                  Add
                </button>
              </div>
              {f.subs.length > 0 && (
                <div className="sub-tags">
                  {f.subs.map((name) => (
                    <span className="sub-tag" key={name}>
                      {name}
                      <button type="button" aria-label={`Remove ${name}`} onClick={() => removeSub(name)}>
                        <Svg n="close" size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Field>

            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setF(null)}>
                Cancel
              </button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy || uploading}>
                {busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : f.slug ? 'Save changes' : 'Add category'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        count(deleting.slug) > 0 ? (
          <Modal title="Cannot delete category" onClose={() => setDeleting(null)}>
            <div className="confirm-body">
              <p>
                {`“${deleting.name}” currently has ${count(deleting.slug)} product${count(deleting.slug) === 1 ? '' : 's'}. Move or delete ${count(deleting.slug) === 1 ? 'that product' : 'those products'} first.`}
              </p>
              <div className="aform-act">
                <button type="button" className="abtn" onClick={() => setDeleting(null)}>Got it</button>
              </div>
            </div>
          </Modal>
        ) : (
          <ConfirmModal
            title="Delete category"
            message={`Delete “${deleting.name}”? This cannot be undone.`}
            confirmLabel="Delete category"
            busy={delBusy}
            onCancel={() => !delBusy && setDeleting(null)}
            onConfirm={del}
          />
        )
      )}
    </div>
  )
}
