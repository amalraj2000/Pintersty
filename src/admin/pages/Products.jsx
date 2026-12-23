import { useMemo, useState } from 'react'
import { compressImage, IMAGE_ACCEPT } from '../imgutil.js'
import { api } from '../../api.js'
import { useAdmin } from '../adminStore.jsx'
import { productImg } from '../../data/images.js'
import { AdmSelect, Badge, ConfirmModal, DataTable, Field, IconBtn, Modal, Svg, Switch, Thumb, fmt, Stats } from '../ui.jsx'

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
  options: [],
  description: '',
  isNew: false,
  popular: false,
  gift: false,
  featured: false,
  fresh: false,
  bestseller: false,
  video: '',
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

const compressProductImg = (file) => compressImage(file, { max: 1200 })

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
  const [vidBusy, setVidBusy] = useState(false)
  // upload a video straight to R2 with a short-lived signed link, then store its public link on the product
  const uploadVideo = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    if (file.size > 40 * 1024 * 1024) { alert('Video is too large (40 MB max). Trim or compress it first.'); return }
    setVidBusy(true)
    try {
      const u = await api('/api/admin/video-upload', { method: 'POST', admin: true, body: { type: file.type, size: file.size } })
      const r = await fetch(u.uploadUrl, { method: 'PUT', body: file, headers: { 'content-type': file.type } })
      if (!r.ok) throw new Error('upload')
      setF((cur) => ({ ...cur, video: u.publicUrl }))
    } catch (err) {
      alert(err?.message && err.message !== 'upload' && !/fetch/i.test(err.message) ? err.message : 'Video upload failed. Make sure the R2 bucket allows uploads from this site (CORS), then try again.')
    }
    setVidBusy(false)
  }
  const [delBusy, setDelBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [drag, setDrag] = useState(false)
  const [customHex, setCustomHex] = useState('#ee2761')
  const [customName, setCustomName] = useState('')
  const [colorOpen, setColorOpen] = useState(false) // the colour picker appears once "+ Color" is pressed (or the product already has colours)
  const [formErr, setFormErr] = useState({})

  const catName = (s) => categories.find((c) => c.slug === s)?.name || s
  const catOpts = useMemo(
    () => categories.map((c) => ({ value: c.slug, label: c.name })),
    [categories]
  )

  const newestProducts = useMemo(() => [...products].sort((a, b) => b.id - a.id), [products])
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
      options: (Array.isArray(p.options) ? p.options : []).map((o) => ({ name: o.name, text: (o.values || []).join(', ') })),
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
    const files = Array.from(fileList || []).filter((fl) => fl.type?.startsWith('image/') || /\.(jpe?g|jfif|png|apng|webp|avif|gif|bmp|ico|svg|tiff?|heic|heif)$/i.test(fl.name || ''))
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
    const opts = (f.options || []).filter((o) => String(o.name || '').trim() || String(o.text || '').trim())
    if (opts.some((o) => !String(o.name || '').trim() || !String(o.text || '').split(',').some((v) => v.trim()))) errs.options = 'Give each option a name and at least one value, e.g. Size → S, M, L.'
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
      options: opts.map((o) => ({ name: String(o.name).trim(), values: String(o.text).split(',').map((v) => v.trim()).filter(Boolean) })),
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

      <Stats label="Products summary" items={[
        { label: 'Total products', value: stats.total, sub: 'In catalog' },
        { label: 'Active', value: stats.active, sub: 'Live on store' },
        { label: 'Low / sold out', value: stats.lowOrOut, sub: 'Stock 5 or less' },
        { label: 'Drafts', value: stats.drafts, sub: 'Hidden from store' },
      ]} />

      <DataTable
        rows={newestProducts}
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
            key: 'tags',
            label: 'Home tags',
            render: (p) => (
              <div className="tagcell">
                {p.gift && <Badge s="gift">Gift pick</Badge>}
                {p.featured && <Badge s="featured">Featured</Badge>}
                {p.fresh && <Badge s="fresh">Fresh drop</Badge>}
                {p.bestseller && <Badge s="featured">Best seller</Badge>}
                {!p.gift && !p.featured && !p.fresh && !p.bestseller && <span className="adm-mute">—</span>}
              </div>
            ),
          },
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
                    accept={IMAGE_ACCEPT}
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

            <Field label="Options (size, material…)" hint="Name the option, then type the choices separated by commas. Customers pick one on the product page." span error={formErr.options}>
              <div className="opt-rows">
                {(f.options || []).map((o, i) => (
                  <div className="opt-row" key={i}>
                    <input type="text" value={o.name} placeholder="Option name (e.g. Size)" maxLength={24} aria-label="Option name" onChange={(e) => setF((cur) => ({ ...cur, options: cur.options.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)) }))} />
                    <input type="text" value={o.text} placeholder="Values, comma separated (e.g. S, M, L)" aria-label="Option values" onChange={(e) => setF((cur) => ({ ...cur, options: cur.options.map((x, n) => (n === i ? { ...x, text: e.target.value } : x)) }))} />
                    <button type="button" className="opt-x" aria-label="Remove option" onClick={() => setF((cur) => ({ ...cur, options: cur.options.filter((_, n) => n !== i) }))}><Svg n="close" size={14} /></button>
                  </div>
                ))}
                <div className="opt-add">
                  {['Size', 'Material', 'Style'].filter((n) => !(f.options || []).some((o) => o.name.toLowerCase() === n.toLowerCase())).map((n) => (
                    <button type="button" key={n} className="abtn ghost" onClick={() => setF((cur) => ({ ...cur, options: [...(cur.options || []), { name: n, text: '' }] }))}>+ {n}</button>
                  ))}
                  {!(colorOpen || (f.colors || []).length > 0) && <button type="button" className="abtn ghost" onClick={() => setColorOpen(true)}>+ Color</button>}
                  {(f.options || []).length < 6 && <button type="button" className="abtn ghost" onClick={() => setF((cur) => ({ ...cur, options: [...(cur.options || []), { name: '', text: '' }] }))}>+ Custom</button>}
                </div>
                {(colorOpen || (f.colors || []).length > 0) && (
                  <div className="opt-colors">
                    <strong style={{ fontSize: '.9rem' }}>Colours</strong>
                    <div className="clr-presets">
                      {COLOR_PRESETS.map((c) => {
                        const on = (f.colors || []).some((x) => x.hex.toLowerCase() === c.hex.toLowerCase())
                        return (
                          <button type="button" key={c.hex} className={`clr-preset${on ? ' on' : ''}`} onClick={() => toggleColorPreset(c)}>
                            <i className="clr-dot" style={{ background: c.hex }} />{c.name}
                          </button>
                        )
                      })}
                    </div>
                    <div className="clr-custom">
                      <input type="color" value={customHex} onChange={(e) => setCustomHex(e.target.value)} aria-label="Pick a colour" />
                      <input type="text" value={customName} placeholder="Colour name (e.g. Ocean Blue)" maxLength={24} onChange={(e) => setCustomName(e.target.value)} />
                      <button type="button" className="abtn ghost" onClick={addCustomColor}>Add colour</button>
                    </div>
                    {(f.colors || []).length > 0 && (
                      <div className="clr-selected">
                        {f.colors.map((c) => (
                          <span className="clr-chip" key={c.hex}>
                            <i className="clr-dot" style={{ background: c.hex }} />{c.name}
                            <button type="button" aria-label={`Remove ${c.name}`} onClick={() => removeColor(c.hex)}><Svg n="close" size={12} /></button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Field>

            <Field label="Description" span>
              <textarea
                rows={8}
                className="desc-ta"
                value={f.description || ''}
                onChange={(e) => setF({ ...f, description: e.target.value })}
                placeholder="Describe materials, size, and what makes it special…"
              />
            </Field>

            <Field label="Video link (optional)" span>
              <input
                value={f.video || ''}
                onChange={(e) => setF({ ...f, video: e.target.value })}
                placeholder="https://youtube.com/watch?v=… · Instagram reel · Vimeo · or a .mp4 link"
              />
              <label className="adm-mute" style={{ cursor: 'pointer', display: 'inline-block', margin: '6px 0' }}>
                <input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={uploadVideo} />
                <b style={{ color: 'var(--pink)' }}>{vidBusy ? 'Uploading video…' : '⬆ Upload a video file instead (plays with no logos or buttons)'}</b>
              </label>
              <br />
              <small className="adm-mute">Shown as the last item in the product photo gallery. Leave empty for no video.</small>
            </Field>

            <div className="af span checks">
              {[
                ['gift', 'Gift pick'],
                ['featured', 'Featured product'],
                ['fresh', 'Fresh drop'],
                ['bestseller', 'Best seller'],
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
