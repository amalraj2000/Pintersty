import { useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { productImg } from '../../data/images.js'
import { AdmSelect, Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, Switch, Thumb, fmt } from '../ui.jsx'

const blank = {
  name: '',
  category: '',
  price: '',
  mrp: '',
  stock: 20,
  emoji: '',
  image: '',
  images: [],
  colors: [],
  description: '',
  isNew: false,
  popular: false,
  gift: false,
  status: 'active',
}

const bgs = ['#ffd6e8', '#d9f3e4', '#ffe9c7', '#e4dcff', '#d6ecff', '#fff3bf', '#ffd0d6']

const COLOR_PRESETS = [
  { name: 'Blush Pink', hex: '#f7b2c7' },
  { name: 'Berry Rose', hex: '#ee2761' },
  { name: 'Cream', hex: '#f7ebd5' },
  { name: 'Lavender', hex: '#cab8f5' },
  { name: 'Mint', hex: '#aee5c9' },
  { name: 'Sky Blue', hex: '#a9d6fa' },
  { name: 'Peach', hex: '#ffbe9f' },
  { name: 'Butter', hex: '#fae08c' },
  { name: 'Cocoa', hex: '#7a5446' },
  { name: 'Charcoal', hex: '#342b31' },
]

function compressProductImg(file) {
  return new Promise((resolve, reject) => {
    if (!file.type?.startsWith('image/')) {
      reject(new Error('Please select valid image files (JPG, PNG, WebP, GIF).'))
      return
    }
    const r = new FileReader()
    r.onerror = () => reject(new Error('Could not read one of the selected images.'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Could not decode one of the selected images.'))
      im.onload = () => {
        const s = Math.min(1, 900 / Math.max(im.width, im.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(im.width * s))
        c.height = Math.max(1, Math.round(im.height * s))
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        let url = c.toDataURL('image/webp', 0.82)
        if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', 0.82)
        resolve(url)
      }
      im.src = r.result
    }
    r.readAsDataURL(file)
  })
}

const normalizeColors = (colors) =>
  (Array.isArray(colors) ? colors : []).map((c) =>
    typeof c === 'string' ? { name: c, hex: c } : { name: c.name || c.hex, hex: c.hex || '#ee2761' }
  )

const normalizeImages = (p) => {
  const arr = Array.isArray(p?.images) ? p.images.filter(Boolean) : []
  const list = []
  if (p?.image) list.push(p.image)
  arr.forEach((src) => {
    if (!list.includes(src)) list.push(src)
  })
  return list
}

export default function Products() {
  const { products, categories, saveProducts, notify } = useAdmin()
  const [f, setF] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [delBusy, setDelBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [drag, setDrag] = useState(false)
  const [customHex, setCustomHex] = useState('#ee2761')
  const [customName, setCustomName] = useState('')
  const [formErr, setFormErr] = useState({})

  const catName = (s) => categories.find((c) => c.slug === s)?.name || s
  const catOpts = useMemo(
    () => categories.map((c) => ({ value: c.slug, label: c.name })),
    [categories]
  )

  const stats = useMemo(() => {
    const total = products.length
    const active = products.filter((p) => p.status === 'active').length
    const lowOrOut = products.filter((p) => Number(p.stock) <= 5).length
    const drafts = total - active
    return { total, active, lowOrOut, drafts }
  }, [products])

  const openCreate = () => {
    setFormErr({})
    setCustomName('')
    setF({ ...blank, category: categories[0]?.slug || '' })
  }

  const openEdit = (p) => {
    setFormErr({})
    setCustomName('')
    setF({
      ...p,
      images: normalizeImages(p),
      colors: normalizeColors(p.colors),
    })
  }

  const toggle = async (p) => {
    const nextStatus = p.status === 'active' ? 'draft' : 'active'
    const err = await saveProducts(
      products.map((x) => (x.id === p.id ? { ...x, status: nextStatus } : x))
    )
    if (!err) notify(`${p.name} set to ${nextStatus}`)
  }

  const addFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((fl) => fl.type?.startsWith('image/'))
    if (!files.length) return
    setUploading(true)
    try {
      const results = await Promise.all(files.map((fl) => compressProductImg(fl)))
      setF((cur) => {
        const merged = [...cur.images, ...results]
        return { ...cur, images: merged, image: merged[0] || '' }
      })
      notify(`Added ${results.length} photo${results.length === 1 ? '' : 's'}. Save product to publish.`)
    } catch (e) {
      notify(e.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const setPrimaryImage = (idx) => {
    setF((cur) => {
      if (idx === 0) return cur
      const next = [...cur.images]
      const [picked] = next.splice(idx, 1)
      next.unshift(picked)
      return { ...cur, images: next, image: next[0] || '' }
    })
  }

  const removeImage = (idx) => {
    setF((cur) => {
      const next = cur.images.filter((_, i) => i !== idx)
      return { ...cur, images: next, image: next[0] || '' }
    })
  }

  const toggleColorPreset = (preset) => {
    setF((cur) => {
      const exists = cur.colors.some((c) => c.hex.toLowerCase() === preset.hex.toLowerCase())
      return {
        ...cur,
        colors: exists
          ? cur.colors.filter((c) => c.hex.toLowerCase() !== preset.hex.toLowerCase())
          : [...cur.colors, preset],
      }
    })
  }

  const addCustomColor = () => {
    const hex = customHex.trim().toLowerCase()
    const name = customName.trim() || hex.toUpperCase()
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return notify('Pick a valid color.', 'error')
    setF((cur) => {
      if (cur.colors.some((c) => c.hex.toLowerCase() === hex)) return cur
      return { ...cur, colors: [...cur.colors, { name, hex }] }
    })
    setCustomName('')
  }

  const removeColor = (hex) => {
    setF((cur) => ({ ...cur, colors: cur.colors.filter((c) => c.hex.toLowerCase() !== hex.toLowerCase()) }))
  }

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const errs = {}
    if (!String(f.name || '').trim()) errs.name = 'Product name is required.'
    if (!f.category) errs.category = 'Choose a category.'
    if (!Number.isFinite(Number(f.price)) || !(Number(f.price) > 0)) errs.price = 'Enter a valid price above 0.'
    if (f.mrp !== '' && f.mrp !== undefined && (!Number.isFinite(Number(f.mrp)) || Number(f.mrp) < Number(f.price || 0))) {
      errs.mrp = 'MRP must be equal to or higher than selling price.'
    }
    if (f.stock !== '' && f.stock !== undefined && (!Number.isFinite(Number(f.stock)) || Number(f.stock) < 0)) {
      errs.stock = 'Stock cannot be negative.'
    }
    setFormErr(errs)
    if (Object.keys(errs).length) return

    setBusy(true)
    const imgs = f.images.filter(Boolean)
    const base = {
      ...f,
      name: String(f.name).trim(),
      price: +f.price,
      mrp: +f.mrp || +f.price,
      stock: Math.max(0, Math.floor(+f.stock || 0)),
      images: imgs,
      image: imgs[0] || '',
      colors: normalizeColors(f.colors),
    }
    let next
    if (f.id) next = products.map((p) => (p.id === f.id ? { ...p, ...base } : p))
    else {
      const id = Math.max(0, ...products.map((p) => p.id)) + 1
      let handle = base.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `product-${id}`
      if (products.some((p) => p.handle === handle)) handle += '-' + id
      next = [...products, { ...base, id, handle, bg: bgs[id % bgs.length], rating: '4.5', reviews: 0 }]
    }
    const err = await saveProducts(next)
    setBusy(false)
    if (!err) {
      notify(f.id ? 'Product updated' : 'Product added')
      setF(null)
    }
  }

  const del = async () => {
    const p = deleting
    if (!p || delBusy) return
    setDelBusy(true)
    const err = await saveProducts(products.filter((x) => x.id !== p.id))
    setDelBusy(false)
    if (!err) {
      notify('Product deleted')
      setDeleting(null)
    }
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Products</h1>
          <p>Manage inventory, upload multiple photos per product, and offer color choices on the storefront.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={openCreate}>
            <Svg n="plus" size={15} /> Add product
          </button>
        </div>
      </div>

      <div className="meta-strip" aria-label="Products summary">
        <div className="meta-cell">
          <small>Total products</small>
          <strong>{stats.total}</strong>
          <span>In catalog</span>
        </div>
        <div className="meta-cell">
          <small>Active</small>
          <strong>{stats.active}</strong>
          <span>Live on store</span>
        </div>
        <div className="meta-cell">
          <small>Low / sold out</small>
          <strong>{stats.lowOrOut}</strong>
          <span>Stock 5 or less</span>
        </div>
        <div className="meta-cell">
          <small>Drafts</small>
          <strong>{stats.drafts}</strong>
          <span>Hidden from store</span>
        </div>
      </div>

      <DataTable
        rows={products}
        pageSize={10}
        searchText={(p) => `${p.name} ${catName(p.category)}`}
        filters={[
          { key: 'cat', label: 'All categories', options: categories.map((c) => ({ value: c.slug, label: c.name })), get: (p) => p.category },
          {
            key: 'st',
            label: 'All statuses',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'draft', label: 'Draft' },
            ],
            get: (p) => p.status,
          },
        ]}
        columns={[
          { key: 'img', label: 'Image', render: (p) => <Thumb p={p} /> },
          {
            key: 'name',
            label: 'Product',
            render: (p) => {
              const photoCount = normalizeImages(p).length
              const colorCount = normalizeColors(p.colors).length
              const meta = [
                p.isNew && 'New',
                p.popular && 'Popular',
                p.gift && 'Gift',
                photoCount > 1 && `${photoCount} photos`,
                colorCount > 0 && `${colorCount} color${colorCount === 1 ? '' : 's'}`,
              ].filter(Boolean)
              return (
                <div className="cell2">
                  <b>{p.name}</b>
                  <small>{meta.join(' · ') || catName(p.category)}</small>
                </div>
              )
            },
          },
          { key: 'cat', label: 'Category', render: (p) => catName(p.category) },
          {
            key: 'price',
            label: 'Price',
            render: (p) => (
              <div className="cell2 adm-num">
                <b>{fmt(p.price)}</b>
                {p.mrp > p.price && <small><s>{fmt(p.mrp)}</s></small>}
              </div>
            ),
          },
          {
            key: 'stock',
            label: 'Stock',
            render: (p) => (
              <Badge s={p.stock <= 0 ? 'out' : p.stock <= 5 ? 'low' : 'ok'}>
                {p.stock <= 0 ? 'Sold out' : p.stock}
              </Badge>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (p) => (
              <div className="stcell">
                <Switch on={p.status === 'active'} onChange={() => toggle(p)} label={`Toggle ${p.name} status`} />
                <Badge s={p.status}>{p.status === 'active' ? 'Active' : 'Draft'}</Badge>
              </div>
            ),
          },
          {
            key: 'act',
            label: 'Actions',
            render: (p) => (
              <div className="acts">
                <IconBtn title={`Edit ${p.name}`} onClick={() => openEdit(p)}>
                  <Svg n="edit" size={15} />
                </IconBtn>
                <IconBtn danger title={`Delete ${p.name}`} onClick={() => setDeleting(p)}>
                  <Svg n="trash" size={15} />
                </IconBtn>
              </div>
            ),
          },
        ]}
      />

      {f && (
        <Modal title={f.id ? 'Edit product' : 'Add product'} onClose={() => !busy && setF(null)} wide>
          <form className="aform" onSubmit={save} noValidate>
            <Field label="Product name" span error={formErr.name}>
              <input
                value={f.name}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, name: '' }))
                  setF({ ...f, name: e.target.value })
                }}
                placeholder="e.g. Strawberry Milk Gel Pen Set"
                required
              />
            </Field>

            <Field label="Category" error={formErr.category}>
              <AdmSelect
                fullWidth
                searchable
                placeholder="Choose category…"
                value={f.category}
                onChange={(val) => {
                  setFormErr((x) => ({ ...x, category: '' }))
                  setF({ ...f, category: val })
                }}
                options={catOpts}
              />
            </Field>

            <Field label="Status">
              <AdmSelect
                fullWidth
                value={f.status}
                onChange={(val) => setF({ ...f, status: val })}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </Field>

            <Field label="Selling price (₹)" error={formErr.price}>
              <input
                type="number"
                min="1"
                value={f.price}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, price: '' }))
                  setF({ ...f, price: e.target.value })
                }}
                required
              />
            </Field>

            <Field label="MRP (₹)" hint="Leave blank or same as price for no discount" error={formErr.mrp}>
              <input
                type="number"
                min="0"
                value={f.mrp}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, mrp: '' }))
                  setF({ ...f, mrp: e.target.value })
                }}
              />
            </Field>

            <Field label="Stock quantity" error={formErr.stock}>
              <input
                type="number"
                min="0"
                value={f.stock}
                onChange={(e) => {
                  setFormErr((x) => ({ ...x, stock: '' }))
                  setF({ ...f, stock: e.target.value })
                }}
              />
            </Field>

            <Field
              label={`Product photos (${f.images.length || (f.id ? 1 : 0)})`}
              hint="Upload multiple photos. The first photo is used as the main cover image."
              span
            >
              <div className="gal-grid">
                {f.images.length === 0 && f.id && (
                  <div className="gal-item primary" title="Default storefront image">
                    <span className="gal-cover-tag default">Default</span>
                    <img src={productImg(f)} alt={`${f.name || 'Product'} default`} />
                    <div className="gal-bar">
                      <span className="gal-def-txt">Built-in</span>
                    </div>
                  </div>
                )}
                {f.images.map((src, idx) => (
                  <div className={`gal-item${idx === 0 ? ' primary' : ''}`} key={`${idx}-${src.length}-${src.slice(-16)}`}>
                    {idx === 0 && <span className="gal-cover-tag">Cover</span>}
                    <img src={src} alt={`Product photo ${idx + 1}`} referrerPolicy="no-referrer" />
                    <div className="gal-bar">
                      {idx > 0 ? (
                        <button type="button" onClick={() => setPrimaryImage(idx)} title="Set as cover">
                          Cover
                        </button>
                      ) : <span />}
                      <button type="button" className="del" onClick={() => removeImage(idx)} title="Remove photo">
                        ×
                      </button>
                    </div>
                  </div>
                ))}
                <label
                  htmlFor="prod-multi-files"
                  className={`gal-add${drag ? ' drag' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDrag(false)
                    addFiles(e.dataTransfer.files)
                  }}
                >
                  <input
                    id="prod-multi-files"
                    type="file"
                    accept="image/*"
                    multiple
                    className="bn-file-input"
                    disabled={uploading}
                    onChange={(e) => {
                      addFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                  {uploading ? <span className="btn-spin" aria-hidden="true" /> : <Svg n="upload" size={20} />}
                  <span>{uploading ? 'Adding…' : 'Add photos'}</span>
                </label>
              </div>
            </Field>

            <Field
              label={`Color options (${f.colors.length})`}
              hint="Choose presets or add a custom swatch so customers can select colors."
              span
            >
              <div className="clr-presets">
                {COLOR_PRESETS.map((preset) => {
                  const active = f.colors.some((c) => c.hex.toLowerCase() === preset.hex.toLowerCase())
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      className={`clr-preset${active ? ' on' : ''}`}
                      onClick={() => toggleColorPreset(preset)}
                    >
                      <span className="clr-dot" style={{ background: preset.hex }} aria-hidden="true" />
                      {preset.name}
                    </button>
                  )
                })}
              </div>

              <div className="clr-custom">
                <input
                  type="color"
                  aria-label="Pick custom color"
                  value={customHex}
                  onChange={(e) => setCustomHex(e.target.value)}
                />
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Custom color name (e.g. Matcha Green)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomColor()
                    }
                  }}
                />
                <button type="button" className="abtn ghost" onClick={addCustomColor}>
                  + Add color
                </button>
              </div>

              {f.colors.length > 0 && (
                <div className="clr-selected">
                  {f.colors.map((c) => (
                    <span className="clr-chip" key={c.hex}>
                      <span className="clr-dot" style={{ background: c.hex }} aria-hidden="true" />
                      {c.name}
                      <button type="button" aria-label={`Remove ${c.name}`} onClick={() => removeColor(c.hex)}>
                        <Svg n="close" size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Field>

            <Field label="Description" span>
              <textarea
                rows={3}
                value={f.description || ''}
                onChange={(e) => setF({ ...f, description: e.target.value })}
                placeholder="Describe materials, size, and what makes it special…"
              />
            </Field>

            <div className="af span checks">
              {[
                ['isNew', 'New arrival'],
                ['popular', 'Popular pick'],
                ['gift', 'Gift pick'],
              ].map(([k, l]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={!!f[k]}
                    onChange={(e) => setF({ ...f, [k]: e.target.checked })}
                  />
                  {l}
                </label>
              ))}
            </div>

            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setF(null)}>
                Cancel
              </button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy || uploading}>
                {busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : f.id ? 'Save changes' : 'Save product'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal
          title="Delete product"
          message={`Delete “${deleting.name}”? This cannot be undone.`}
          confirmLabel="Delete product"
          busy={delBusy}
          onCancel={() => !delBusy && setDeleting(null)}
          onConfirm={del}
        />
      )}
    </div>
  )
}
