import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, Field, IconBtn, Ico, Thumb, Modal, PageHead, Switch, fmt, ConfirmModal } from '../ui.jsx'

const blank = { name: '', category: '', price: '', mrp: '', stock: 20, emoji: '🎁', image: '', description: '', isNew: false, popular: false, gift: false, status: 'active' }
const bgs = ['#ffd6e8', '#d9f3e4', '#ffe9c7', '#e4dcff', '#d6ecff', '#fff3bf', '#ffd0d6']

function shrink(file, cb) {
  const r = new FileReader()
  r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 640 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.8)) }; im.src = r.result }
  r.readAsDataURL(file)
}

export default function Products() {
  const { products, categories, saveProducts, notify } = useAdmin()
  const [f, setF] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const catName = (s) => categories.find((c) => c.slug === s)?.name || s
  const toggle = (p) => { saveProducts(products.map((x) => x.id === p.id ? { ...x, status: x.status === 'active' ? 'draft' : 'active' } : x)); notify(`${p.name} set to ${p.status === 'active' ? 'draft' : 'active'}`) }
  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const base = { ...f, price: +f.price, mrp: +f.mrp || +f.price, stock: +f.stock }
    let next
    if (f.id) next = products.map((p) => p.id === f.id ? { ...p, ...base } : p)
    else {
      const id = Math.max(0, ...products.map((p) => p.id)) + 1
      let handle = f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `product-${id}`
      if (products.some((p) => p.handle === handle)) handle += '-' + id
      next = [...products, { ...base, id, handle, bg: bgs[id % bgs.length], rating: '4.5', reviews: 0 }]
    }
    const err = await saveProducts(next)
    setBusy(false); if (!err) { notify('Product saved'); setF(null) }
  }
  const del = async () => { const p = deleting; if (!p) return; setBusy(true); const err = await saveProducts(products.filter((x) => x.id !== p.id)); setBusy(false); if (!err) { notify('Product deleted'); setDeleting(null) } }
  return (
    <>
      <PageHead title="Products" sub="Set a product to Draft to hide it from the storefront. Stock of 0 shows as Sold out."><button className="abtn" onClick={() => setF({ ...blank, category: categories[0]?.slug })}>+ Add product</button></PageHead>
      <DataTable rows={products} pageSize={10} searchText={(p) => `${p.name} ${catName(p.category)}`}
        filters={[{ key: 'cat', label: 'All categories', options: categories.map((c) => c.name), get: (p) => catName(p.category) }, { key: 'st', label: 'All statuses', options: ['active', 'draft'], get: (p) => p.status }]}
        columns={[
          { key: 'img', label: 'Image', render: (p) => <Thumb p={p} /> },
          { key: 'name', label: 'Product', sortBy: (p) => p.name, render: (p) => <div className="cell2"><b>{p.name}</b><small>{(p.isNew ? 'New · ' : '') + (p.popular ? 'Popular · ' : '') + (p.gift ? 'Gift' : '')}</small></div> },
          { key: 'cat', label: 'Category', render: (p) => catName(p.category) },
          { key: 'price', label: 'Price', sortBy: (p) => p.price, render: (p) => <div className="cell2"><b>{fmt(p.price)}</b>{p.mrp > p.price && <small><s>{fmt(p.mrp)}</s></small>}</div> },
          { key: 'stock', label: 'Stock', sortBy: (p) => p.stock, render: (p) => <Badge s={p.stock <= 0 ? 'out' : p.stock <= 5 ? 'low' : 'ok'}>{p.stock <= 0 ? 'Sold out' : p.stock}</Badge> },
          { key: 'status', label: 'Status', render: (p) => <div className="stcell"><Switch on={p.status === 'active'} onChange={() => toggle(p)} label="Toggle status" /><Badge s={p.status} /></div> },
          { key: 'act', label: 'Actions', render: (p) => <div className="acts"><IconBtn title="Edit" onClick={() => setF({ ...p })}><Ico n="edit" /></IconBtn><IconBtn danger title="Delete" onClick={() => setDeleting(p)}><Ico n="trash" /></IconBtn></div> },
        ]} />
      {f && (
        <Modal title={f.id ? 'Edit product' : 'Add product'} onClose={() => setF(null)} wide>
          <form className="aform" onSubmit={save}>
            <Field label="Product name" span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Category"><select required value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></Field>
            <Field label="Status"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="active">Active</option><option value="draft">Draft</option></select></Field>
            <Field label="Selling price (₹)"><input required type="number" min="1" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
            <Field label="MRP (₹)" hint="Leave empty for no discount"><input type="number" min="0" value={f.mrp} onChange={(e) => setF({ ...f, mrp: e.target.value })} /></Field>
            <Field label="Stock quantity"><input required type="number" min="0" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></Field>
            <Field label="Product photo" hint="Optional. Resized automatically." span>
              <div className="upl">{f.image && <img src={f.image} alt="" />}<input type="file" accept="image/*" onChange={(e) => e.target.files[0] && shrink(e.target.files[0], (d) => setF({ ...f, image: d }))} />{f.image && <button type="button" className="abtn ghost sm" onClick={() => setF({ ...f, image: '' })}>Remove</button>}</div>
            </Field>
            <Field label="Description" span><textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <div className="af span checks">{[['isNew', 'New arrival'], ['popular', 'Popular pick'], ['gift', 'Gift pick']].map(([k, l]) => <label key={k}><input type="checkbox" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} /> {l}</label>)}</div>
            <div className="aform-act span"><button type="button" className="abtn ghost" disabled={busy} onClick={() => setF(null)}>Cancel</button><button className="abtn" disabled={busy}>{busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : 'Save product'}</button></div>
          </form>
        </Modal>
      )}
      {deleting && <ConfirmModal message={`Delete “${deleting.name}”? This cannot be undone.`} busy={busy} onCancel={() => !busy && setDeleting(null)} onConfirm={del} />}
    </>
  )
}
