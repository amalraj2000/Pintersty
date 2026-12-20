import { useMemo, useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Badge, ConfirmModal, DataTable, Field, IconBtn, ImageThumb, Modal, Svg, Switch, Stats } from '../ui.jsx'

const today = () => new Date().toISOString().slice(0, 10)
const blank = () => ({ title: '', excerpt: '', body: '', emoji: '📝', image: '', status: 'published', date: today() })
const fmt = (d) => { const t = new Date(d); return isNaN(t) ? d : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }

function compress(file) {
  return new Promise((resolve, reject) => {
    if (!file.type?.startsWith('image/')) return reject(new Error('Please choose an image file.'))
    const r = new FileReader()
    r.onerror = () => reject(new Error('Could not read the image file.'))
    r.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Could not decode the image file.'))
      im.onload = () => {
        const s = Math.min(1, 1100 / Math.max(im.width, im.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s))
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

export default function Blog() {
  const { posts, savePosts, notify } = useAdmin()
  const [f, setF] = useState(null)
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [delBusy, setDelBusy] = useState(false)

  const stats = useMemo(() => {
    const live = posts.filter((p) => p.status === 'published').length
    return { total: posts.length, live, draft: posts.length - live }
  }, [posts])

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try { const url = await compress(file); setF((c) => ({ ...c, image: url })) } catch (e) { notify(e.message, 'error') } finally { setUploading(false) }
  }

  const toggle = async (p) => {
    const next = p.status === 'published' ? 'draft' : 'published'
    const e = await savePosts(posts.map((x) => (x.id === p.id ? { ...x, status: next } : x)))
    if (!e) notify(next === 'published' ? 'Post published' : 'Post moved to drafts')
  }

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const title = String(f.title || '').trim()
    const errs = {}
    if (!title) errs.title = 'A title is required.'
    if (!String(f.body || '').trim()) errs.body = 'Write something for the post.'
    setErr(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const entry = { ...f, title, excerpt: String(f.excerpt || '').trim() || String(f.body).trim().split(/\n+/)[0].slice(0, 160) }
    const list = f.id
      ? posts.map((p) => (p.id === f.id ? { ...p, ...entry } : p))
      : [{ ...entry, id: Math.max(0, ...posts.map((p) => p.id)) + 1, slug: '' }, ...posts]
    const er = await savePosts(list)
    setBusy(false)
    if (!er) { notify(f.id ? 'Post updated' : 'Post added'); setF(null) }
  }

  const del = async () => {
    if (!deleting || delBusy) return
    setDelBusy(true)
    const er = await savePosts(posts.filter((p) => p.id !== deleting.id))
    setDelBusy(false)
    if (!er) { notify('Post deleted'); setDeleting(null) }
  }

  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Blog</h1>
          <p>Write journal posts for the storefront. Published posts appear on the Blog page straight away.</p>
        </div>
        <div className="mod-head-act">
          <button type="button" className="abtn big" onClick={() => { setErr({}); setF(blank()) }}>
            <Svg n="plus" size={15} /> New post
          </button>
        </div>
      </div>

      <Stats label="Blog summary" items={[
        { label: 'Total posts', value: stats.total, sub: 'All posts' },
        { label: 'Published', value: stats.live, sub: 'Live on the store' },
        { label: 'Drafts', value: stats.draft, sub: 'Hidden from shoppers' },
      ]} />

      <DataTable
        rows={[...posts].sort((a, b) => b.id - a.id)}
        pageSize={10}
        rowKey="id"
        searchText={(p) => `${p.title} ${p.excerpt}`}
        filters={[{ key: 'st', label: 'All statuses', options: [{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }], get: (p) => p.status }]}
        empty="No posts yet. Add your first one."
        columns={[
          { key: 'cover', label: 'Cover', render: (p) => (p.image ? <ImageThumb src={p.image} alt={p.title} /> : <span className="cat-ic" style={{ background: '#ffe3ee' }}>{p.emoji || '📝'}</span>) },
          { key: 'title', label: 'Post', render: (p) => <div className="cell2"><b>{p.title}</b><small>/blog/{p.slug}</small></div> },
          { key: 'date', label: 'Date', render: (p) => <span>{fmt(p.date)}</span> },
          { key: 'status', label: 'Status', render: (p) => (
            <div className="stcell">
              <Switch on={p.status === 'published'} onChange={() => toggle(p)} label={`Toggle ${p.title} visibility`} />
              <Badge s={p.status === 'published' ? 'active' : 'inactive'}>{p.status === 'published' ? 'Published' : 'Draft'}</Badge>
            </div>
          ) },
          { key: 'act', label: 'Actions', render: (p) => (
            <div className="acts">
              {p.status === 'published' && <a className="icon-btn" href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" title="View on store" aria-label={`View ${p.title}`}><Svg n="external" size={15} /></a>}
              <IconBtn title={`Edit ${p.title}`} onClick={() => { setErr({}); setF({ ...p }) }}><Svg n="edit" size={15} /></IconBtn>
              <IconBtn danger title={`Delete ${p.title}`} onClick={() => setDeleting(p)}><Svg n="trash" size={15} /></IconBtn>
            </div>
          ) },
        ]}
      />

      {f && (
        <Modal title={f.id ? 'Edit post' : 'New post'} wide onClose={() => !busy && setF(null)}>
          <form className="aform" onSubmit={save} noValidate>
            <div className="span cat-preview-row">
              <div className="cat-preview-box" style={{ background: '#ffe3ee' }}>
                {f.image ? <img src={f.image} alt="" /> : f.emoji || '📝'}
              </div>
              <div className="cat-preview-meta">
                <strong>{f.title || 'Post title preview'}</strong>
                <small>{fmt(f.date)}</small>
              </div>
              <div className="bn-drop-actions">
                <input id="blog-cover" type="file" accept="image/*" className="bn-file-input" disabled={uploading} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} />
                <label htmlFor="blog-cover" className="abtn subtle sm" style={{ cursor: 'pointer' }}>
                  {uploading ? <span className="btn-spin" aria-hidden="true" /> : <Svg n="upload" size={14} />}
                  {uploading ? 'Uploading…' : 'Upload cover'}
                </label>
                {f.image && <button type="button" className="abtn ghost sm" onClick={() => setF({ ...f, image: '' })}>Remove photo</button>}
              </div>
            </div>

            <Field label="Title" span error={err.title}>
              <input value={f.title} onChange={(e) => { setErr((x) => ({ ...x, title: '' })); setF({ ...f, title: e.target.value }) }} placeholder="e.g. 5 ways to make your desk cute" />
            </Field>
            <Field label="Emoji" hint="Shown if there is no cover photo">
              <input value={f.emoji || ''} onChange={(e) => setF({ ...f, emoji: e.target.value })} placeholder="📝" />
            </Field>
            <Field label="Publish date">
              <input type="date" value={f.date || ''} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </Field>
            <Field label="Short summary" span hint="Optional. Defaults to the first paragraph.">
              <input value={f.excerpt || ''} maxLength={300} onChange={(e) => setF({ ...f, excerpt: e.target.value })} placeholder="One line shoppers see in the list" />
            </Field>
            <Field label="Post content" span error={err.body} hint="Leave a blank line between paragraphs.">
              <textarea rows={10} value={f.body} onChange={(e) => { setErr((x) => ({ ...x, body: '' })); setF({ ...f, body: e.target.value }) }} placeholder="Write your post…" />
            </Field>
            <Field label="Visibility" span>
              <label className="toggle-row" style={{ cursor: 'pointer' }}>
                <Switch on={f.status === 'published'} onChange={(v) => setF({ ...f, status: v ? 'published' : 'draft' })} label="Published" />
                <span>{f.status === 'published' ? 'Published — visible on the store' : 'Draft — hidden from shoppers'}</span>
              </label>
            </Field>

            <div className="aform-act span">
              <button type="button" className="abtn ghost big" disabled={busy} onClick={() => setF(null)}>Cancel</button>
              <button type="submit" className="abtn big" aria-busy={busy} disabled={busy || uploading}>
                {busy ? <><span className="btn-spin" aria-hidden="true" /> Saving…</> : f.id ? 'Save changes' : 'Publish post'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && <ConfirmModal message={`Delete “${deleting.title}”? This can't be undone.`} busy={delBusy} onCancel={() => setDeleting(null)} onConfirm={del} />}
    </div>
  )
}
