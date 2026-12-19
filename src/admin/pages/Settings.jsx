import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Field, PageHead, Switch, ImageThumb, ConfirmModal } from '../ui.jsx'
import { defaultSettings } from '../../data/seed.js'

const PRESET_IMAGES = [
  ['hero-desk', 'Korean Desk Flatlay (Hero)'],
  ['hero-plushie', 'Plushies & Ribbon Gifts'],
  ['promo-gifts', 'Curated Gift Boxes'],
  ['promo-cozy', 'Cozy Room Corner'],
]

export default function Settings() {
  const { settings, saveSettings, notify } = useAdmin()
  const [s, setS] = useState({
    ...defaultSettings,
    ...settings,
    banners: Array.isArray(settings.banners) && settings.banners.length ? settings.banners : defaultSettings.banners,
  })
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('Store')
  const [removeIdx, setRemoveIdx] = useState(null)
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })

  const setBanner = (idx, patch) => {
    const next = s.banners.map((b, i) => (i === idx ? { ...b, ...patch } : b))
    setS({ ...s, banners: next })
  }
  const addBanner = () => {
    setS({
      ...s,
      banners: [
        ...s.banners,
        {
          id: 'b' + Date.now(),
          badge: 'Featured Drop',
          title: 'New Cute Arrivals 💖',
          subtitle: 'Handpicked kawaii stationery and gifts.',
          ctaText: 'Shop Now',
          ctaLink: '/collections/all',
          image: 'hero-desk',
          active: true,
        },
      ],
    })
  }
  const removeBanner = (idx) => {
    if (s.banners.length <= 1) return notify('Keep at least one banner.')
    setS({ ...s, banners: s.banners.filter((_, i) => i !== idx) })
    setRemoveIdx(null)
  }
  const moveBanner = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= s.banners.length) return
    const next = [...s.banners]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setS({ ...s, banners: next })
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    const err = await saveSettings({ ...s, defaultTheme: 'berry', freeShip: +s.freeShip, shipFee: +s.shipFee })
    setSaving(false)
    if (!err) notify('Settings saved. The storefront is updated.')
  }

  return (
    <>
      <PageHead title="Site settings" sub="Changes apply to the storefront straight away." />
      <form onSubmit={save} className="set-grid">
        <div className="settings-tabs span">{['Store', 'Shipping', 'Appearance', 'Social'].map((t) => <button type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)} key={t}>{t}</button>)}</div>
        {tab === 'Store' && <>
        <div className="card aform"><h3 className="span">Store details</h3>
          <Field label="Store name"><input value={s.storeName} onChange={set('storeName')} /></Field>
          <Field label="Tagline"><input value={s.tagline} onChange={set('tagline')} /></Field>
          <Field label="Contact email"><input type="email" value={s.email} onChange={set('email')} /></Field>
          <Field label="Phone"><input value={s.phone} onChange={set('phone')} /></Field>
          <Field label="WhatsApp number" hint="With country code, e.g. 919876543210 (used by the chat button)" span><input value={s.whatsapp} onChange={set('whatsapp')} /></Field>
          <Field label="Address" span><textarea rows={2} value={s.address} onChange={set('address')} /></Field>
        </div>
        <div className="card aform"><h3 className="span">Shipping & payments</h3>
          <Field label="Free shipping above (₹)"><input type="number" min="0" value={s.freeShip} onChange={set('freeShip')} /></Field>
          <Field label="Shipping fee below that (₹)"><input type="number" min="0" value={s.shipFee} onChange={set('shipFee')} /></Field>
          <div className="af span row2"><span>Cash on delivery</span><Switch on={s.codEnabled} onChange={(v) => setS({ ...s, codEnabled: v })} label="COD" /></div>
        </div>
        </>}
        {tab === 'Shipping' && <div className="card aform"><h3 className="span">Shipping & payments</h3>
          <Field label="Free shipping above (₹)"><input type="number" min="0" value={s.freeShip} onChange={set('freeShip')} /></Field><Field label="Shipping fee below that (₹)"><input type="number" min="0" value={s.shipFee} onChange={set('shipFee')} /></Field><div className="af span row2"><span>Cash on delivery</span><Switch on={s.codEnabled} onChange={(v) => setS({ ...s, codEnabled: v })} label="COD" /></div>
        </div>}
        {tab === 'Appearance' && <>
        <div className="card aform"><h3 className="span">Storefront</h3>
          <div className="af span row2"><span>Show announcement bar</span><Switch on={s.announcementOn} onChange={(v) => setS({ ...s, announcementOn: v })} label="Announcement" /></div>
          <Field label="Announcement text" span><input value={s.promoText} onChange={set('promoText')} /></Field>
          <div className="af row2"><span>Maintenance mode</span><Switch on={s.maintenance} onChange={(v) => setS({ ...s, maintenance: v })} label="Maintenance" /></div>
        </div>
        <div className="card aform"><h3 className="span">Social links</h3>
          <Field label="Instagram" span><input value={s.instagram || ''} onChange={set('instagram')} placeholder="https://instagram.com/…" /></Field>
          <Field label="Pinterest" span><input value={s.pinterest || ''} onChange={set('pinterest')} /></Field>
          <Field label="YouTube" span><input value={s.youtube || ''} onChange={set('youtube')} /></Field>
          <Field label="Facebook" span><input value={s.facebook || ''} onChange={set('facebook')} placeholder="https://facebook.com/…" /></Field>
        </div>

        <div className="card aform banner-manager" style={{ gridColumn: '1 / -1' }}>
          <div className="span" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Hero Banners</h3>
            <button type="button" className="abtn" onClick={addBanner}>+ Add banner slide</button>
          </div>
          {s.banners.map((b, idx) => (
            <div key={b.id || idx} className="span" style={{ border: '1px solid #f0d7e3', borderRadius: 14, padding: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))', gap: 12, background: '#fff8fb' }}>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong>Slide {idx + 1}</strong><ImageThumb src={/^https?:/.test(b.image || '') ? b.image : ''} alt={`Banner ${idx + 1}`} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Switch on={b.active !== false} onChange={(v) => setBanner(idx, { active: v })} label="Active" />
                  <button type="button" className="abtn ghost" onClick={() => moveBanner(idx, -1)} disabled={idx === 0}>↑</button>
                  <button type="button" className="abtn ghost" onClick={() => moveBanner(idx, 1)} disabled={idx === s.banners.length - 1}>↓</button>
                  <button type="button" className="abtn ghost" onClick={() => setRemoveIdx(idx)}>Remove</button>
                </div>
              </div>
              <Field label="Headline"><input value={b.title || ''} onChange={(e) => setBanner(idx, { title: e.target.value })} /></Field>
              <Field label="Badge text"><input value={b.badge || ''} onChange={(e) => setBanner(idx, { badge: e.target.value })} /></Field>
              <Field label="Subtitle" span><input value={b.subtitle || ''} onChange={(e) => setBanner(idx, { subtitle: e.target.value })} /></Field>
              <Field label="Button text"><input value={b.ctaText || ''} onChange={(e) => setBanner(idx, { ctaText: e.target.value })} /></Field>
              <Field label="Button link"><input value={b.ctaLink || ''} onChange={(e) => setBanner(idx, { ctaLink: e.target.value })} placeholder="/collections/new-arrivals" /></Field>
              <Field label="Preset image">
                <select value={PRESET_IMAGES.some(([k]) => k === b.image) ? b.image : ''} onChange={(e) => e.target.value && setBanner(idx, { image: e.target.value })}>
                  <option value="">Custom URL…</option>
                  {PRESET_IMAGES.map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                </select>
              </Field>
              <Field label="Banner image key or URL"><input value={b.image || ''} onChange={(e) => setBanner(idx, { image: e.target.value })} placeholder="hero-desk or https://..." /></Field>
            </div>
          ))}
        </div>
        </>}
        {tab === 'Social' && <div className="card aform"><h3 className="span">Social links</h3>
          <Field label="Instagram" span><input value={s.instagram || ''} onChange={set('instagram')} placeholder="https://instagram.com/…" /></Field><Field label="Pinterest" span><input value={s.pinterest || ''} onChange={set('pinterest')} /></Field><Field label="YouTube" span><input value={s.youtube || ''} onChange={set('youtube')} /></Field><Field label="Facebook" span><input value={s.facebook || ''} onChange={set('facebook')} placeholder="https://facebook.com/…" /></Field>
        </div>}

        <div className="set-save sticky-save"><span>Changes apply to your storefront</span><button className="abtn big" disabled={saving}>{saving ? <><span className="btn-spin" aria-hidden="true" /> Saving settings…</> : 'Save settings'}</button></div>
      </form>
      {removeIdx !== null && <ConfirmModal message={`Remove banner slide ${removeIdx + 1}?`} onCancel={() => setRemoveIdx(null)} onConfirm={() => removeBanner(removeIdx)} />}
    </>
  )
}
