import { useEffect, useMemo, useState } from 'react'
import { withSeasonal, XMAS_ID, NEWYEAR_ID } from '../../data/season.js'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAdmin } from '../adminStore.jsx'
import { ConfirmModal, Field, IconBtn, Modal, Svg, Switch } from '../ui.jsx'
import { defaultSettings } from '../../data/seed.js'
import { BANNER_PRESETS, bannerImg } from '../../data/images.js'

const PRESET_LIST = [
  ['hero-desk', 'Desk Flatlay'],
  ['hero-plushie', 'Plushies'],
  ['promo-gifts', 'Gift Boxes'],
  ['promo-cozy', 'Cozy Corner'],
]

const LINK_OPTIONS = [
  ['/collections/new-arrivals', 'New Arrivals'],
  ['/collections/all', 'Shop (all products)'],
  ['/collections/best-sellers', 'Best Sellers'],
]

const TABS = [
  ['store', 'Store', 'store'],
  ['banners', 'Banners', 'image'],
  ['shipping', 'Shipping & storefront', 'truck'],
  ['social', 'Social links', 'share'],
]

const MAX_FILE_BYTES = 8 * 1024 * 1024

// Banner 1 = the hero slider (any number of slides). Banners 2 and 3 are the two fixed promo banners on the home page.
const cloneBanners = (list) =>
  withSeasonal(Array.isArray(list) && list.length ? list : defaultSettings.banners).map((b) => ({ active: true, ...b }))
const clonePromos = (list) => defaultSettings.promos.map((d, i) => ({ ...d, ...(Array.isArray(list) ? list[i] : {}) }))

const makeState = (settings = {}) => ({
  ...defaultSettings,
  ...settings,
  instagram: settings.instagram ?? defaultSettings.instagram,
  pinterest: settings.pinterest ?? defaultSettings.pinterest,
  youtube: settings.youtube ?? defaultSettings.youtube,
  facebook: settings.facebook ?? defaultSettings.facebook,
  freeShip: settings.freeShip ?? defaultSettings.freeShip,
  shipFee: settings.shipFee ?? defaultSettings.shipFee,
  banners: cloneBanners(settings.banners),
  promos: clonePromos(settings.promos),
})

const dataUrlBytes = (u = '') => {
  const i = u.indexOf(',')
  if (i === -1) return 0
  return Math.round(((u.length - i - 1) * 3) / 4)
}

const formatKb = (bytes) => {
  if (!bytes) return ''
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

const sourceLabel = (img = '') => {
  if (!img) return 'No image'
  if (img.startsWith('data:')) return `Uploaded image · ${formatKb(dataUrlBytes(img))}`
  if (/^https?:\/\//.test(img) || img.startsWith('/')) return 'Custom URL'
  const match = PRESET_LIST.find(([k]) => k === img)
  return match ? `Default · ${match[1]}` : `Preset · ${img}`
}

const defaultImageFor = (banner, idx) => {
  const byId = [...defaultSettings.banners, ...defaultSettings.promos].find((b) => b.id === banner.id)
  if (byId) return byId.image
  return defaultSettings.banners[idx % defaultSettings.banners.length]?.image || 'hero-desk'
}

function compressBanner(file) {
  return new Promise((resolve, reject) => {
    if (!file.type?.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG, WebP, or GIF).'))
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('Image is larger than 8 MB. Choose a smaller file.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode this image file.'))
      img.onload = () => {
        const maxW = 1600
        const maxH = 900
        const scale = Math.min(1, maxW / img.width, maxH / img.height)
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, w, h)
        // visually identical at banner size, far fewer bytes: start at .84 and step down (never below .72) until it is under ~230 KB
        let q = 0.84, type = 'webp'
        let url = canvas.toDataURL('image/webp', q)
        if (!url.startsWith('data:image/webp')) { type = 'jpeg'; url = canvas.toDataURL('image/jpeg', q) }
        while (Math.floor((url.length - url.indexOf(',') - 1) * 0.75) > 230 * 1024 && q > 0.72) { q = Math.round((q - 0.03) * 100) / 100; url = canvas.toDataURL('image/' + type, q) }
        resolve({ url, width: w, height: h })
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function BannerSlideCard({
  banner,
  idx,
  total,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onNotify,
  label,
}) {
  const { categories } = useAdmin()
  // fixed pages first, then every category from the store
  const linkOptions = [...LINK_OPTIONS, ...(categories || []).map((c) => [`/collections/${c.slug}`, c.name])]
  const { notify } = useAdmin()
  const [drag, setDrag] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  const previewSrc = !imgFailed ? bannerImg(banner.image) : ''
  const defaultKey = defaultImageFor(banner, idx)
  const isDefaultImage = banner.image === defaultKey
  const fileId = `banner-file-${banner.id || idx}`

  useEffect(() => {
    setImgFailed(false)
  }, [banner.image])

  const handleFile = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const { url, width, height } = await compressBanner(file)
      onChange({ image: url })
      onNotify(`Banner image uploaded (${width}×${height}). Save settings to publish.`)
    } catch (e) {
      notify(e.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <article className={`bn-card${banner.active === false ? ' inactive' : ''}`}>
      <div className="bn-card-head">
        <div className="bn-card-title">
          <strong>{label || `Slide ${idx + 1}`}</strong>
          <span className="bn-meta">
            {banner.id === XMAS_ID ? 'Seasonal · shows on the storefront 1–31 December' : banner.id === NEWYEAR_ID ? `Seasonal · ${banner.active === false ? 'switched off: turn it on when you want it' : 'shown on the storefront'}` : `${sourceLabel(banner.image)} · ${banner.active === false ? 'Hidden' : 'Visible'}`}
          </span>
        </div>
        <div className="bn-card-tools">
          <div className="bn-vis">
            <span>{banner.active === false ? 'Hidden' : 'Active'}</span>
            <Switch
              on={banner.active !== false}
              onChange={(v) => onChange({ active: v })}
              label={`Toggle slide ${idx + 1} visibility`}
            />
          </div>
          {onMove && (
            <>
              <IconBtn title="Move slide up" disabled={idx === 0} onClick={() => onMove(-1)}>
                <Svg n="up" size={15} />
              </IconBtn>
              <IconBtn title="Move slide down" disabled={idx === total - 1} onClick={() => onMove(1)}>
                <Svg n="down" size={15} />
              </IconBtn>
            </>
          )}
          {onDuplicate && (
            <IconBtn title="Duplicate slide" onClick={onDuplicate}>
              <Svg n="copy" size={15} />
            </IconBtn>
          )}
          {onRemove && (
            <IconBtn danger title="Remove slide" onClick={onRemove}>
              <Svg n="trash" size={15} />
            </IconBtn>
          )}
        </div>
      </div>

      <div className="bn-body">
        <div className="bn-visual">
          <div className={`bn-preview${onMove ? ' hero' : ''}${banner.imageOnly ? ' img-only' : ''}${banner.id === XMAS_ID ? ' xmas' : banner.id === NEWYEAR_ID ? ' newyear' : ''}`} aria-label={`Live preview of slide ${idx + 1}`}>
            {previewSrc && (
              <img
                src={previewSrc}
                alt={banner.title || `Banner slide ${idx + 1}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
              />
            )}
            <div className="bn-preview-scrim" aria-hidden="true" />
            {onMove && banner.badge && <span className="bn-burst" aria-hidden="true"><b>{banner.badge}</b></span>}
            {onMove && (banner.id === XMAS_ID || banner.id === NEWYEAR_ID) && <span className="bn-snow" aria-hidden="true" />}
            <div className="bn-preview-copy">
              {banner.badge && <span className="bn-preview-kicker">{banner.badge}</span>}
              <h4>{banner.title || 'Your banner headline'}</h4>
              {banner.subtitle && <p>{banner.subtitle}</p>}
              <span className="bn-preview-cta">
                {banner.ctaText || 'Shop Now'} <Svg n="arrowRight" size={12} sw={2.2} />
              </span>
            </div>
          </div>

          <div
            className={`bn-drop${drag ? ' drag' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              handleFile(e.dataTransfer.files?.[0])
            }}
          >
            <div className="bn-drop-txt">
              <span className="bn-drop-ico">
                <Svg n="upload" size={17} />
              </span>
              <div>
                <strong>{uploading ? 'Optimizing image…' : 'Upload custom banner'}</strong>
                <small>Drag & drop or browse · JPG, PNG, WebP (recommended 16:7)</small>
              </div>
            </div>
            <div className="bn-drop-actions">
              <input
                id={fileId}
                type="file"
                accept="image/*"
                className="bn-file-input"
                disabled={uploading}
                onChange={(e) => {
                  handleFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <label htmlFor={fileId} className="abtn subtle sm" style={{ cursor: 'pointer' }}>
                {uploading ? <span className="btn-spin" aria-hidden="true" /> : <Svg n="upload" size={14} />}
                {uploading ? 'Uploading…' : 'Choose image'}
              </label>
              {!isDefaultImage && (
                <button
                  type="button"
                  className="abtn ghost sm"
                  onClick={() => {
                    onChange({ image: defaultKey })
                    onNotify(`Slide ${idx + 1} reset to default banner.`)
                  }}
                >
                  <Svg n="reset" size={13} /> Reset default
                </button>
              )}
            </div>
          </div>

          <div className="bn-presets-wrap">
            <span className="bn-presets-label">Or pick a built-in banner</span>
            <div className="bn-presets">
              {banner.image && !BANNER_PRESETS[banner.image] && previewSrc && (
                <button type="button" className="bn-preset on" title="The image you uploaded (currently used)" onClick={() => {}}>
                  <img src={previewSrc} alt="Your uploaded banner" referrerPolicy="no-referrer" />
                  <span>Your upload</span>
                </button>
              )}
              {PRESET_LIST.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`bn-preset${banner.image === key ? ' on' : ''}`}
                  onClick={() => {
                    onChange({ image: key })
                  }}
                >
                  <img src={BANNER_PRESETS[key]} alt={label} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bn-fields">
          {(
            <div className="span toggle-row" style={{ marginBottom: 2 }}>
              <div className="toggle-row-txt">
                <strong>Show the image only</strong>
                <small>Hides the headline, badge, subtitle and button, so your uploaded banner picture is shown on its own. Clicking it still opens the button link below.</small>
              </div>
              <Switch on={!!banner.imageOnly} onChange={(v) => onChange({ imageOnly: v })} label={`Show slide ${idx + 1} as image only`} />
            </div>
          )}
          <Field label="Headline">
            <input
              value={banner.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="e.g. Cute Things… Happier You!"
            />
          </Field>
          <Field label="Badge / kicker">
            <input
              value={banner.badge || ''}
              onChange={(e) => onChange({ badge: e.target.value })}
              placeholder="e.g. New Season Drop"
            />
          </Field>
          <Field label="Subtitle" span>
            <textarea
              rows={2}
              value={banner.subtitle || ''}
              onChange={(e) => onChange({ subtitle: e.target.value })}
              placeholder="Short supporting line displayed under the headline"
            />
          </Field>
          <Field label="Button text">
            <input
              value={banner.ctaText || ''}
              onChange={(e) => onChange({ ctaText: e.target.value })}
              placeholder="Explore New Arrivals"
            />
          </Field>
          <Field label="Button link">
            {(() => {
              const v = banner.ctaLink || ''
              const known = linkOptions.some(([h]) => h === v)
              return (
                <>
                  <select value={known ? v : '__custom'} onChange={(e) => onChange({ ctaLink: e.target.value === '__custom' ? (known ? '/' : v) : e.target.value })}>
                    {linkOptions.map(([h, l]) => <option key={h} value={h}>{l}</option>)}
                    <option value="__custom">Custom link…</option>
                  </select>
                  {!known && <input style={{ marginTop: 8 }} value={v} onChange={(e) => onChange({ ctaLink: e.target.value })} placeholder="/collections/… or https://…" />}
                </>
              )
            })()}
          </Field>
          <Field
            label="Custom image URL"
            hint={
              banner.image?.startsWith('data:')
                ? 'Using an uploaded image. Paste a URL here to replace it.'
                : 'Optional external URL (https://…) or preset key.'
            }
            span
          >
            <input
              value={banner.image?.startsWith('data:') ? '' : banner.image || ''}
              onChange={(e) => onChange({ image: e.target.value.trim() || defaultKey })}
              placeholder={banner.image?.startsWith('data:') ? 'Uploaded image active' : 'https://example.com/banner.jpg'}
            />
          </Field>
        </div>
      </div>
    </article>
  )
}

export default function Settings() {
  const { settings, saveSettings, notify } = useAdmin()
  const [s, setS] = useState(() => makeState(settings))
  const [bnTab, setBnTab] = useState(0) // 0 = Banner 1 (hero slider), 1 / 2 = the two promo banners
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(makeState(settings)))
  const [saving, setSaving] = useState(false)
  const [qs] = useSearchParams()
  const loc = useLocation()
  const { section } = useParams()
  const nav = useNavigate()
  const tab = TABS.some(([id]) => id === section) ? section : 'store'
  const setTab = (id) => nav(`/admin/settings/${id}`)
  const [removeIdx, setRemoveIdx] = useState(null)
  const [resetAll, setResetAll] = useState(false)
  const [errors, setErrors] = useState({})
  // "Turn off" in the red bar: every click switches to the right tab, scrolls to the option and focuses it
  useEffect(() => {
    if (qs.get('focus') !== 'maintenance') return
    const t = setTimeout(() => {
      const el = document.getElementById('mt-row')
      if (!el) return
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash')
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.querySelector('button[role=switch]')?.focus({ preventScroll: true })
    }, 450)
    return () => clearTimeout(t)
  }, [loc.key])
  const [mtAsk, setMtAsk] = useState(false)
  const [mtBusy, setMtBusy] = useState(false)

  useEffect(() => {
    const next = makeState(settings)
    const json = JSON.stringify(next)
    setSavedJson(json)
    setS(next)
  }, [settings])

  const dirty = useMemo(() => JSON.stringify(s) !== savedJson, [s, savedJson])
  const activeBannerCount = s.banners.filter((b) => b.active !== false).length
  const waDigits = String(s.whatsapp || '').replace(/\D/g, '')

  const setField = (k) => (e) => {
    setErrors((prev) => ({ ...prev, [k]: '' }))
    setS((cur) => ({ ...cur, [k]: e.target.value }))
  }

  const setBanner = (idx, patch) => {
    setS((cur) => ({
      ...cur,
      banners: cur.banners.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    }))
  }

  const setPromo = (idx, patch) => {
    setS((cur) => ({ ...cur, promos: cur.promos.map((b, i) => (i === idx ? { ...b, ...patch } : b)) }))
  }

  const addBanner = () => {
    setS((cur) => ({
      ...cur,
      banners: [
        ...cur.banners,
        {
          id: 'b' + Date.now(),
          badge: 'Featured Drop',
          title: 'New Cute Arrivals',
          subtitle: 'Handpicked kawaii stationery and gifts.',
          ctaText: 'Shop Now',
          ctaLink: '/collections/new-arrivals',
          image: 'hero-desk',
          active: true,
        },
      ],
    }))
    notify('Added a new slide. Customize it and save settings.')
  }

  const duplicateBanner = (idx) => {
    setS((cur) => {
      const copy = { ...cur.banners[idx], id: 'b' + Date.now() }
      const next = [...cur.banners]
      next.splice(idx + 1, 0, copy)
      return { ...cur, banners: next }
    })
  }

  const removeBanner = (idx) => {
    if (s.banners.length <= 1) {
      setRemoveIdx(null)
      notify('Keep at least one banner slide.', 'error')
      return
    }
    setS((cur) => ({ ...cur, banners: cur.banners.filter((_, i) => i !== idx) }))
    setRemoveIdx(null)
  }

  const moveBanner = (idx, dir) => {
    const target = idx + dir
    setS((cur) => {
      if (target < 0 || target >= cur.banners.length) return cur
      const next = [...cur.banners]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return { ...cur, banners: next }
    })
  }

  const restoreDefaultBanners = () => {
    setS((cur) => ({ ...cur, banners: cloneBanners(defaultSettings.banners), promos: clonePromos(defaultSettings.promos) }))
    setResetAll(false)
    notify('Default banners restored. Save settings to publish.')
  }

  const validate = () => {
    const nextErr = {}
    if (!String(s.storeName || '').trim()) nextErr.storeName = 'Store name is required.'
    if (s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s.email).trim())) {
      nextErr.email = 'Enter a valid email address.'
    }
    if (String(s.freeShip ?? '').trim() === '' || Number(s.freeShip) < 0 || Number.isNaN(Number(s.freeShip))) {
      nextErr.freeShip = 'Enter 0 or a positive amount.'
    }
    if (String(s.shipFee ?? '').trim() === '' || Number(s.shipFee) < 0 || Number.isNaN(Number(s.shipFee))) {
      nextErr.shipFee = 'Enter 0 or a positive amount.'
    }
    for (const key of ['instagram', 'pinterest', 'youtube', 'facebook']) {
      const val = String(s[key] || '').trim()
      if (val && !/^https?:\/\/\S+/i.test(val)) {
        nextErr[key] = 'Enter a full URL starting with https:// or http://'
      }
    }
    setErrors(nextErr)
    if (Object.keys(nextErr).length) {
      if (nextErr.storeName || nextErr.email) setTab('store')
      else if (nextErr.freeShip || nextErr.shipFee) setTab('shipping')
      else if (nextErr.instagram || nextErr.pinterest || nextErr.youtube || nextErr.facebook) setTab('social')
      return false
    }
    return true
  }

  const setMaintenance = async (on) => {
    setMtBusy(true)
    const err = await saveSettings({ ...settings, maintenance: on })
    setMtBusy(false)
    setMtAsk(false)
    if (!err) notify(on ? 'Maintenance mode is ON. The storefront is closed.' : 'Maintenance mode is OFF. The store is open again.')
  }

  const discard = () => {
    setS(JSON.parse(savedJson))
    setErrors({})
    notify('Unsaved changes discarded.')
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving || !validate()) return
    setSaving(true)
    const payload = {
      ...s,
      storeName: String(s.storeName || '').trim(),
      email: String(s.email || '').trim(),
      defaultTheme: 'berry',
      freeShip: Math.max(0, Number(s.freeShip) || 0),
      shipFee: Math.max(0, Number(s.shipFee) || 0),
    }
    const err = await saveSettings(payload)
    setSaving(false)
    if (!err) {
      setSavedJson(JSON.stringify(payload))
      notify('Settings saved. The storefront is updated.')
    }
  }

  return (
    <form onSubmit={save} className="set-shell" noValidate>

      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Site settings</h1>
          <p>Manage store details, upload hero banners, shipping rates, and social channels.</p>
        </div>
        <div className="mod-head-act">
          <a href="/" target="_blank" rel="noreferrer" className="abtn ghost">
            <Svg n="external" size={14} /> Open storefront
          </a>
        </div>
      </div>

      <nav className="set-tabs" aria-label="Site settings sections">
        {TABS.map(([id, label, ic]) => (
          <Link key={id} to={`/admin/settings/${id}`} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined}>
            <Svg n={ic} size={15} /> {label}
          </Link>
        ))}
      </nav>

      {tab === 'store' && (
        <div className="set-cols">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Brand identity</h2>
                <p>Shown in your storefront header, footer, and customer emails.</p>
              </div>
            </div>
            <div className="set-fields">
              <div className={`af${errors.storeName ? ' err' : ''}`}>
                <span>Store name</span>
                <input
                  value={s.storeName}
                  onChange={setField('storeName')}
                  placeholder="Pinterstey"
                  required
                />
                {errors.storeName && <span className="ferr">{errors.storeName}</span>}
              </div>
              <Field label="Tagline">
                <input
                  value={s.tagline}
                  onChange={setField('tagline')}
                  placeholder="Every gift tells a story"
                />
              </Field>
              <Field label="Business address" span>
                <textarea
                  rows={3}
                  value={s.address}
                  onChange={setField('address')}
                  placeholder="Street, city, state, PIN code"
                />
              </Field>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Contact & support</h2>
                <p>Used on the contact page and floating WhatsApp button.</p>
              </div>
            </div>
            <div className="set-fields">
              <div className={`af span${errors.email ? ' err' : ''}`}>
                <span>Support email</span>
                <input
                  type="email"
                  value={s.email}
                  onChange={setField('email')}
                  placeholder="hello@pintersty.com"
                />
                {errors.email && <span className="ferr">{errors.email}</span>}
              </div>
              <Field label="Phone number">
                <input
                  value={s.phone}
                  onChange={setField('phone')}
                  placeholder="+91 98765 43210"
                />
              </Field>
              <Field label="WhatsApp number" hint="Digits with country code, e.g. 919876543210">
                <input
                  value={s.whatsapp}
                  onChange={setField('whatsapp')}
                  placeholder="919876543210"
                />
              </Field>
              {waDigits && (
                <div className="set-hint-box span">
                  <span>WhatsApp chat link ready for +{waDigits}</span>
                  <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">
                    Test chat link
                  </a>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'banners' && (
        <div className="set-stack">
          <nav className="set-tabs sub" aria-label="Banners">
            {['Banner 1 · Hero slider', ...s.promos.map((_, i) => `Banner ${i + 2} · ${i === 0 ? 'Gifts promo' : 'Cosy corner promo'}`)].map((label, i) => (
              <button key={i} type="button" className={bnTab === i ? 'on' : ''} aria-current={bnTab === i ? 'true' : undefined} onClick={() => setBnTab(i)}>{label}</button>
            ))}
          </nav>
          {bnTab === 0 && <>
          <div className="bn-head">
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--adm-text)' }}>
                Banner 1 · Hero slider
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--adm-muted)' }}>
                Banner 1 is the slider at the top of the home page: add as many slides as you like. Banners 2 and 3 are the two fixed promo banners further down: you can edit them but not add more.
              </p>
            </div>
            <div className="mod-head-act">
              <button type="button" className="abtn ghost" onClick={() => setResetAll(true)}>
                <Svg n="reset" size={14} /> Restore defaults
              </button>
              <button type="button" className="abtn" onClick={addBanner}>
                <Svg n="plus" size={15} /> Add slide
              </button>
            </div>
          </div>

          {activeBannerCount === 0 && (
            <div className="bn-err">
              All slides are currently hidden. The storefront will automatically show the default banners until at least one slide is active.
            </div>
          )}

          <div className="bn-list">
            {s.banners.map((b, idx) => (
              <BannerSlideCard
                key={b.id || idx}
                banner={b}
                idx={idx}
                total={s.banners.length}
                onChange={(patch) => setBanner(idx, patch)}
                onMove={(dir) => moveBanner(idx, dir)}
                onDuplicate={() => duplicateBanner(idx)}
                onRemove={() => setRemoveIdx(idx)}
                onNotify={notify}
              />
            ))}
          </div>
          </>}

          {s.promos.map((p, i) => bnTab === i + 1 && (
            <div key={p.id} className="set-stack">
              <h2 style={{ margin: '14px 0 0', fontSize: 18, fontWeight: 700, color: 'var(--adm-text)' }}>
                Banner {i + 2} · {i === 0 ? 'Gifts promo' : 'Cosy corner promo'}
              </h2>
              <p style={{ margin: '0 0 6px', fontSize: 13.5, color: 'var(--adm-muted)' }}>
                One fixed banner on the home page. Edit its text, link and image, or hide it.
              </p>
              <div className="bn-list">
                <BannerSlideCard
                  banner={p}
                  idx={i}
                  total={2}
                  label={`Banner ${i + 2}`}
                  onChange={(patch) => setPromo(i, patch)}
                  onNotify={notify}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'shipping' && (
        <div className="set-cols">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Shipping & checkout</h2>
                <p>Control free-shipping thresholds and payment methods.</p>
              </div>
            </div>
            <div className="set-fields">
              <div className={`af${errors.freeShip ? ' err' : ''}`}>
                <span>Free shipping above (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={s.freeShip}
                  onChange={setField('freeShip')}
                />
                {errors.freeShip && <span className="ferr">{errors.freeShip}</span>}
              </div>
              <div className={`af${errors.shipFee ? ' err' : ''}`}>
                <span>Shipping fee below threshold (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={s.shipFee}
                  onChange={setField('shipFee')}
                />
                {errors.shipFee && <span className="ferr">{errors.shipFee}</span>}
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <div className="toggle-row">
                <div className="toggle-row-txt">
                  <strong>Cash on delivery</strong>
                  <small>Allow customers to pay in cash when their parcel arrives.</small>
                </div>
                <Switch
                  on={!!s.codEnabled}
                  onChange={(v) => setS((cur) => ({ ...cur, codEnabled: v }))}
                  label="Toggle cash on delivery"
                />
              </div>
            <div style={{ marginTop: 14 }}>
              <Field label="Delivery time (days)">
                <input
                  value={s.deliveryDays ?? '5'}
                  onChange={setField('deliveryDays')}
                  inputMode="numeric"
                  maxLength={7}
                  placeholder="5  (or a range like 3-5)"
                />
              </Field>
              <small className="muted">Shown to customers as "Delivery in {s.deliveryDays ?? '5' ? `${s.deliveryDays ?? '5'} days` : '5 days'}" on product pages, the cart and checkout. Leave empty to hide it.</small>
            </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Storefront bar & availability</h2>
                <p>Manage the top announcement strip and maintenance mode.</p>
              </div>
            </div>
            <div className="toggle-row">
              <div className="toggle-row-txt">
                <strong>Show announcement bar</strong>
                <small>Displays a scrolling promo strip at the top of the store.</small>
              </div>
              <Switch
                on={!!s.announcementOn}
                onChange={(v) => setS((cur) => ({ ...cur, announcementOn: v }))}
                label="Toggle announcement bar"
              />
            </div>
            <div style={{ marginTop: 12 }}>
              <Field label="Announcement text">
                <input
                  value={s.promoText}
                  onChange={setField('promoText')}
                  placeholder="Free shipping on orders over ₹1,000"
                />
              </Field>
              <div className={`promo-preview${s.announcementOn ? '' : ' off'}`}>
                {s.announcementOn
                  ? s.promoText || 'Announcement text preview'
                  : 'Announcement bar is currently hidden'}
              </div>
            </div>
            <div className="toggle-row" style={{ marginTop: 16 }}>
              <div className="toggle-row-txt">
                <strong>Show newsletter signup</strong>
                <small>The "Pouch Club – Sweet drops in your inbox" email box in the storefront footer.</small>
              </div>
              <Switch
                on={s.newsletterOn !== false}
                onChange={(v) => setS((cur) => ({ ...cur, newsletterOn: v }))}
                label="Toggle newsletter signup"
              />
            </div>
            <div className="toggle-row" style={{ marginTop: 16 }}>
              <div className="toggle-row-txt">
                <strong>Show "Watch &amp; Shop" video slider</strong>
                <small>The curved, sliding video strip on the home page (below Pick Your Budget) and on product pages.</small>
              </div>
              <Switch
                on={s.watchShopOn !== false}
                onChange={(v) => setS((cur) => ({ ...cur, watchShopOn: v }))}
                label="Toggle Watch and Shop video slider"
              />
            </div>
            <div className="toggle-row" id="mt-row" style={{ marginTop: 16 }}>
              <div className="toggle-row-txt">
                <strong>Maintenance mode</strong>
                <small>Temporarily replaces the storefront with a "be right back" page.</small>
              </div>
              <Switch
                on={!!settings.maintenance}
                onChange={(v) => (v ? setMtAsk(true) : setMaintenance(false))}
                label="Toggle maintenance mode"
              />
            </div>
          </section>
        </div>
      )}

      {tab === 'social' && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Social profiles</h2>
              <p>Links appear in the storefront footer. Leave blank to hide any channel.</p>
            </div>
          </div>
          {[
            ['instagram', 'Instagram', 'https://instagram.com/yourhandle'],
            ['pinterest', 'Pinterest', 'https://pinterest.com/yourhandle'],
            ['youtube', 'YouTube', 'https://youtube.com/@yourchannel'],
            ['facebook', 'Facebook', 'https://facebook.com/yourpage'],
          ].map(([key, label, placeholder]) => {
            const val = s[key] || ''
            const validUrl = /^https?:\/\//i.test(val.trim())
            return (
              <div className="social-row-wrap" key={key}>
                <div className={`social-row${errors[key] ? ' err' : ''}`}>
                  <label className="social-label" htmlFor={`soc-${key}`}>
                    {label}
                  </label>
                  <input
                    id={`soc-${key}`}
                    type="url"
                    value={val}
                    onChange={setField(key)}
                    placeholder={placeholder}
                  />
                  <a
                    href={validUrl ? val.trim() : '#'}
                    target="_blank"
                    rel="noreferrer"
                    className={`social-open${validUrl ? '' : ' muted-dis'}`}
                    tabIndex={validUrl ? 0 : -1}
                    aria-disabled={!validUrl}
                  >
                    Open <Svg n="external" size={13} />
                  </a>
                </div>
                {errors[key] && <span className="ferr social-err">{errors[key]}</span>}
              </div>
            )
          })}
        </section>
      )}

      <div className={`save-dock${dirty ? ' dirty' : ''}`}>
        <div className="save-dock-info">
          <strong>{dirty ? 'Unsaved changes' : 'All changes saved'}</strong>
          <small>
            {dirty
              ? 'Save settings to apply your updates live on the storefront.'
              : 'Your storefront is up to date.'}
          </small>
        </div>
        <div className="save-dock-act">
          {dirty && (
            <button type="button" className="abtn ghost big" disabled={saving} onClick={discard}>
              Discard
            </button>
          )}
          <button type="submit" className="abtn big" aria-busy={saving} disabled={saving || !dirty}>
            {saving ? (
              <>
                <span className="btn-spin" aria-hidden="true" /> Saving…
              </>
            ) : (
              'Save settings'
            )}
          </button>
        </div>
      </div>

      {removeIdx !== null && (
        <ConfirmModal
          title="Remove banner slide"
          message={`Remove slide ${removeIdx + 1}? You can save settings afterwards to update the storefront.`}
          onCancel={() => setRemoveIdx(null)}
          onConfirm={() => removeBanner(removeIdx)}
        />
      )}

      {resetAll && (
        <ConfirmModal
          title="Restore default banners"
          message={`Replace all current banner slides with the original default ${s.storeName || 'Pinterstey'} banners?`}
          onCancel={() => setResetAll(false)}
          onConfirm={restoreDefaultBanners}
        />
      )}
      {mtAsk && (
        <Modal title="Turn on maintenance mode?" onClose={() => !mtBusy && setMtAsk(false)}>
          <div className="confirm-body">
            <p><b>What will happen:</b></p>
            <ul className="mt-list">
              <li>Customers will see a "We'll be right back" page instead of your store.</li>
              <li>Nobody can browse, add to cart or place new orders.</li>
              <li>This admin panel keeps working, and a red bar reminds you it is on.</li>
            </ul>
            <p>You can turn it off here any time.</p>
            <div className="aform-act">
              <button type="button" className="abtn ghost" disabled={mtBusy} onClick={() => setMtAsk(false)}>Cancel</button>
              <button type="button" className="abtn danger-btn" aria-busy={mtBusy} disabled={mtBusy} onClick={() => setMaintenance(true)}>
                {mtBusy ? <><span className="btn-spin" aria-hidden="true" /> Turning on…</> : 'Yes, turn it on'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </form>
  )
}
