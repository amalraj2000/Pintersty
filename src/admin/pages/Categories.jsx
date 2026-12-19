import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, Field, IconBtn, Ico, Modal, PageHead, Switch, ConfirmModal } from '../ui.jsx'

const blank = { name: '', emoji: '🎀', color: '#ffd6e8', subs: '', status: 'active' }
export const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Categories() {
  const { categories, products, saveCategories, notify } = useAdmin()
  const [f, setF] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const count = (slug) => products.filter((p) => p.category === slug).length
  const toggle = (c) => { saveCategories(categories.map((x) => x.slug === c.slug ? { ...x, status: x.status === 'active' ? 'inactive' : 'active' } : x)); notify(`${c.name} is now ${c.status === 'active' ? 'inactive' : 'active'}`) }
  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const subs = (typeof f.subs === 'string' ? f.subs.split(',') : f.subs).map((s) => s.trim()).filter(Boolean)
    if (!f.slug) {
      const slug = slugify(f.name)
      if (!slug || categories.some((c) => c.slug === slug)) return notify('A category with this name already exists or is invalid')
    }
    setBusy(true)
    const list = f.slug ? categories.map((c) => c.slug === f.slug ? { ...c, ...f, subs } : c) : [...categories, { ...f, slug: slugify(f.name), subs }]
    const err = await saveCategories(list)
    setBusy(false); if (!err) { notify('Category saved'); setF(null) }
  }
  const del = async () => { const c = deleting; if (!c) return; if (count(c.slug)) { notify(`Move or delete its ${count(c.slug)} product(s) first`); setDeleting(null); return } setBusy(true); const err = await saveCategories(categories.filter((x) => x.slug !== c.slug)); setBusy(false); if (!err) { notify('Category deleted'); setDeleting(null) } }
  return (
    <>
      <PageHead title="Categories" sub="Inactive categories are hidden from the storefront, along with their products."><button className="abtn" onClick={() => setF({ ...blank })}>+ Add category</button></PageHead>
      <DataTable rows={categories} pageSize={10} searchText={(c) => `${c.name} ${c.slug}`} filters={[{ key: 'st', label: 'All statuses', options: ['active', 'inactive'], get: (c) => c.status }]}
        rowKey="slug" columns={[
          { key: 'icon', label: 'Icon', render: (c) => <span className="cat-ic" style={{ background: c.color }}>{c.name[0]}</span> },
          { key: 'name', label: 'Name', sortBy: (c) => c.name, render: (c) => <div className="cell2"><b>{c.name}</b><small>/{c.slug}</small></div> },
          { key: 'subs', label: 'Sub-categories', render: (c) => <div className="chips2">{c.subs.slice(0, 3).map((s) => <span key={s}>{s}</span>)}{c.subs.length > 3 && <span>+{c.subs.length - 3}</span>}</div> },
          { key: 'n', label: 'Products', sortBy: (c) => count(c.slug), render: (c) => count(c.slug) },
          { key: 'status', label: 'Status', render: (c) => <div className="stcell"><Switch on={c.status === 'active'} onChange={() => toggle(c)} label="Toggle status" /><Badge s={c.status} /></div> },
          { key: 'act', label: 'Actions', render: (c) => <div className="acts"><IconBtn title="Edit" onClick={() => setF({ ...c, subs: c.subs.join(', ') })}><Ico n="edit" /></IconBtn><IconBtn danger title="Delete" onClick={() => setDeleting(c)}><Ico n="trash" /></IconBtn></div> },
        ]} />
      {f && (
        <Modal title={f.slug ? 'Edit category' : 'Add category'} onClose={() => setF(null)}>
          <form className="aform" onSubmit={save}>
            <Field label="Name" span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Storefront icon" hint="One emoji shown on the shop"><input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} /></Field>
            <Field label="Tile colour"><input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} /></Field>
            <Field label="Sub-categories" hint="Separate with commas" span><input value={f.subs} onChange={(e) => setF({ ...f, subs: e.target.value })} placeholder="Pens, Pencils, Erasers" /></Field>
            <Field label="Status"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
            <div className="aform-act span"><button type="button" className="abtn ghost" disabled={busy} onClick={() => setF(null)}>Cancel</button><button className="abtn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {deleting && <ConfirmModal message={`Delete “${deleting.name}”?`} busy={busy} onCancel={() => !busy && setDeleting(null)} onConfirm={del} />}
    </>
  )
}
