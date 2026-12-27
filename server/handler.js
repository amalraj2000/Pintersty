import crypto from 'node:crypto'
import zlib from 'node:zlib'
import { db, ensure, checkPassword, hashPassword, insProduct, insCategory, insReview, mapProduct, mapCategory, mapOrder, mapReview, mapAdmin, mapCustomer, cleanOptions, mapPost, insPost, PERMS } from './db.js'
import { defaultSettings } from '../src/data/seed.js'
import { SEASONS } from '../src/data/season.js'
import { offload, presignVideoPut, r2Enabled } from './r2.js'
import { okImage, okLink, weakPassword, fingerprint, throttled, noteFail, clearFails, clientIp, sharedLimit, softLimit, lockedDb, noteFailDb, clearFailsDb } from './security.js'
import { rzpEnabled, rzpKeyId, createRzpOrder, fetchRzpPayment, refundRzpPayment, verifyPaymentSignature, verifyWebhookSignature } from './razorpay.js'
import { parseVideo } from '../src/data/video.js'
import { verifyGoogleIdToken } from './googleToken.js'
import { siteBase, originBase, injectHead, robotsTxt, sitemapXml, noscriptBody } from './seo.js'
import { metaFor } from '../src/data/seoShared.js'
import { sendOrderEmail } from './mail.js'
import { mapCoupon, couponDiscount, couponLabel, cleanCouponBody } from './coupons.js'
import { validateCheckout, validateAddress, rules, cleanPhone } from '../src/data/validate.js'

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
let _warnedSecret = false
const secret = () => {
  const s = process.env.SESSION_SECRET || process.env.TURSO_AUTH_TOKEN
  if (s) {
    if (!process.env.SESSION_SECRET && !_warnedSecret && (process.env.VERCEL || process.env.NODE_ENV === 'production')) { _warnedSecret = true; console.warn('[security] SESSION_SECRET is not set: logins are signed with the database token. Set a separate random SESSION_SECRET.') }
    return s
  }
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is not configured')
  return 'dev-secret' // local development only
}
const ip = clientIp
const sign = (payload) => { const body = b64(payload); return `${body}.${crypto.createHmac('sha256', secret()).update(body).digest('base64url')}` }
function verify(token) {
  const [body, sig] = String(token || '').split('.')
  if (!body || !sig) return null
  const good = crypto.createHmac('sha256', secret()).update(body).digest('base64url')
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null } catch { return null }
}

// The public catalog is serialized and gzip-compressed ONCE per refresh; every request after that is a plain buffer write (or a 304 when the browser already has it).
function serveCatalog(req, res, e) {
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Vary', 'Accept-Encoding'); res.setHeader('ETag', e.etag)
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=30'); res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.headers['if-none-match'] === e.etag) { res.statusCode = 304; return res.end() }
  res.statusCode = 200
  if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) { res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Content-Length', e.gz.length); return res.end(e.gz) }
  res.setHeader('Content-Length', e.body.length); return res.end(e.body)
}
const send = (res, code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)) }
const sendCached = (res, data, cc, store) => { const body = JSON.stringify(data); if (store) store(body); res.statusCode = 200; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', cc); res.end(body) }
// Inline base64 images bloat the catalog: swap them for small cacheable /api/media URLs.
const isData = (v) => typeof v === 'string' && v.startsWith('data:')
const vhash = (v) => crypto.createHash('md5').update(v).digest('hex').slice(0, 8)
// List queries never pull the heavy base64 photos out of the database: a photo is swapped in SQL for a tiny '__d:<length>:<tail>' marker
// (it changes whenever the photo changes), which slimProduct/slimCategory turn into a cacheable /api/media URL.
const MARK = (col) => `CASE WHEN ${col} LIKE 'data:%' THEN '__d:'||length(${col})||':'||substr(${col},-24) ELSE ${col} END`
// a cart line's choice is stored as one text: "Blush Pink, Size: M, Material: Cotton". Every group the product defines must be chosen exactly once.
function checkVariant(p, text) {
  const parts = String(text || '').split(', ').map((x) => x.trim()).filter(Boolean)
  const names = (Array.isArray(p.colors) ? p.colors : []).map((c) => (typeof c === 'string' ? c : (c.name || c.hex))).filter(Boolean)
  const used = new Set(); const out = []
  if (names.length) {
    const hit = parts.find((x) => names.includes(x))
    if (!hit) fail(400, `Please choose a colour for ${p.name}.`)
    used.add(hit); out.push(hit)
  }
  for (const o of (Array.isArray(p.options) ? p.options : [])) {
    const hit = parts.find((x) => x.startsWith(o.name + ': ') && o.values.includes(x.slice(o.name.length + 2)))
    if (!hit) fail(400, `Please choose a ${o.name.toLowerCase()} for ${p.name}.`)
    used.add(hit); out.push(hit)
  }
  return out.join(', ')
}
const PRODUCT_COLS = `id,handle,name,category,price,mrp,stock,emoji,${MARK('image')} AS image,(SELECT json_group_array(${MARK('value')}) FROM json_each(CASE WHEN json_valid(images) THEN images ELSE '[]' END)) AS images,colors,options,description,is_new,popular,gift,featured,fresh,bestseller,video,restock,status,bg,rating,reviews`
const CATEGORY_COLS = `slug,name,emoji,color,${MARK('image')} AS image,subs,status,position,description`
const isMark = (v) => typeof v === 'string' && v.startsWith('__d:')
const slimProduct = (p) => {
  const out = { ...p }
  if (isData(out.image) || isMark(out.image)) out.image = `/api/media/p/${p.id}/i?v=${vhash(out.image)}`
  if (Array.isArray(out.images)) out.images = out.images.map((v, n) => (isData(v) || isMark(v) ? `/api/media/p/${p.id}/${n}?v=${vhash(v)}` : v))
  return out
}
// admin lists carry /api/media/… URLs instead of the base64 photos; when the admin saves them back, swap the URLs for the stored photos
const isMediaUrl = (v) => typeof v === 'string' && v.startsWith('/api/media/')
async function restoreProductMedia(c, id, body) {
  const list = [body.image, ...(Array.isArray(body.images) ? body.images : [])]
  if (!list.some(isMediaUrl)) return body
  const r = await c.execute({ sql: 'SELECT image, images FROM products WHERE id=?', args: [id] })
  const row = r.rows[0] ? mapProduct(r.rows[0]) : { image: '', images: [] }
  const fix = (v) => {
    const m = isMediaUrl(v) && /^\/api\/media\/p\/\d+\/(i|\d+)/.exec(v)
    if (!m) return isMediaUrl(v) ? '' : v
    return (m[1] === 'i' ? row.image : row.images?.[Number(m[1])]) || ''
  }
  return { ...body, image: fix(body.image), images: Array.isArray(body.images) ? body.images.map(fix).filter(Boolean) : body.images }
}
async function restoreCategoryImage(c, slug, body) {
  if (!isMediaUrl(body.image)) return body
  const r = await c.execute({ sql: 'SELECT image FROM categories WHERE slug=?', args: [slug] })
  return { ...body, image: r.rows[0]?.image || '' }
}
const slimCategory = (c) => (isData(c.image) || isMark(c.image) ? { ...c, image: `/api/media/c/${c.slug}?v=${vhash(c.image)}` } : c)
const slimPost = (p) => (isData(p.image) ? { ...p, image: `/api/media/b/${p.id}?v=${vhash(p.image)}` } : p)
const slugify = (t) => String(t || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
const _mem = (globalThis.__ptMem ??= { cat: null, media: new Map(), bytes: 0, lists: new Map() })
_mem.lists ??= new Map()
const memClear = () => { _mem.settings = null; _mem.settingsLite = null; _mem.cat = null; _mem.lists.clear(); _mem.media.clear(); _mem.bytes = 0 }
const hardenMedia = (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox"); res.setHeader('Content-Disposition', 'inline; filename="image"'); res.setHeader('Cross-Origin-Resource-Policy', 'same-site') }
function sendDataUri(res, uri, key) {
  const hit = key && _mem.media.get(key)
  if (hit) { res.statusCode = 200; res.setHeader('Content-Type', hit.type); res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); hardenMedia(res); return res.end(hit.buf) }
  const m = /^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(uri || '')
  if (!m) { res.statusCode = 404; return res.end() } // anything that is not a plain raster image is never served
  res.statusCode = 200
  res.setHeader('Content-Type', m[1])
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  hardenMedia(res)
  const buf = Buffer.from(m[2], 'base64')
  if (key && _mem.bytes + buf.length < 40e6) { _mem.media.set(key, { type: m[1], buf }); _mem.bytes += buf.length }
  res.end(buf)
}
class HttpError extends Error { constructor(code, msg, fields) { super(msg); this.code = code; this.fields = fields } }
const fail = (code, msg, fields) => { throw new HttpError(code, msg, fields) }

async function readBody(req, limit = 262144) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string' && req.body) { if (req.body.length > limit) fail(413, 'That request is too large.'); req.rawBody = req.body; try { return JSON.parse(req.body) } catch { fail(400, 'The request was not valid JSON.') } }
  const declared = Number(req.headers?.['content-length'] || 0)
  if (declared > limit) fail(413, 'That request is too large.')
  const chunks = []; let size = 0
  for await (const c of req) { size += c.length; if (size > limit) fail(413, 'That request is too large.'); chunks.push(c) }
  const text = Buffer.concat(chunks).toString()
  req.rawBody = text // the payment webhook is signed over these exact bytes
  if (!text) return {}
  try { const j = JSON.parse(text); return j && typeof j === 'object' ? j : {} } catch { fail(400, 'The request was not valid JSON.') }
}

// settings are read on nearly every order: keep them for 20s in memory (cleared whenever an admin saves anything)
// admin switch for online payment (separate row so it never collides with the site settings JSON); on unless explicitly turned off
const onlineSwitch = async (c) => (await c.execute("SELECT value FROM settings WHERE key='online_pay'")).rows[0]?.value !== 'off'
// full=false (orders, shipping, payment switches) skips the banner/promo photos in SQL: they are stored as base64 inside this row and weigh ~1.6 MB
const getSettings = async (full = true) => {
  const slot = full ? 'settings' : 'settingsLite'
  if (_mem[slot] && Date.now() - _mem[slot].t < 20000) return _mem[slot].v
  const r = await db().execute(full ? "SELECT value FROM settings WHERE key='site'" : "SELECT json_remove(value,'$.banners','$.promos') AS value FROM settings WHERE key='site'")
  const v = { ...defaultSettings, ...(r.rows[0] ? JSON.parse(r.rows[0].value) : {}) }
  _mem[slot] = { t: Date.now(), v }; return v
}
// public catalog: banner/promo photos become small cacheable /api/media/s/... links instead of 1.6 MB of base64 inside the JSON.
// The catalog rebuild never downloads the photos either: SQL swaps each one for a tiny marker (length + tail), exactly like product photos.
const BN_MARK = (col) => `json(json_set(j.value,'$.image',CASE WHEN json_extract(j.value,'$.image') LIKE 'data:%' THEN '__d:'||length(json_extract(j.value,'$.image'))||':'||substr(json_extract(j.value,'$.image'),-24) ELSE json_extract(j.value,'$.image') END))`
const SETTINGS_SLIM_SQL = `SELECT json_remove(s.value,'$.banners','$.promos') AS value,
  (SELECT json_group_array(${BN_MARK()}) FROM json_each(CASE WHEN json_valid(s.value) THEN COALESCE(json_extract(s.value,'$.banners'),'[]') ELSE '[]' END) j) AS banners,
  (SELECT json_group_array(${BN_MARK()}) FROM json_each(CASE WHEN json_valid(s.value) THEN COALESCE(json_extract(s.value,'$.promos'),'[]') ELSE '[]' END) j) AS promos,
  json_type(s.value,'$.banners') AS hb, json_type(s.value,'$.promos') AS hp FROM settings s WHERE s.key='site'`
const FREE_GIFTS_SQL = "SELECT id, name, CASE WHEN image LIKE 'data:%' THEN '__d:'||length(image)||':'||substr(image,-24) ELSE image END AS image FROM free_gifts WHERE active=1 ORDER BY id"
const mapGifts = (rows) => rows.map((g) => { const im = String(g.image || ''); return { id: Number(g.id), name: String(g.name), image: isMark(im) ? `/api/media/g/${Number(g.id)}?v=${vhash(im)}` : im } })
async function getCatalogSettings() {
  const r = (await db().execute(SETTINGS_SLIM_SQL)).rows[0]
  const base = r ? JSON.parse(r.value) : {}
  const out = { ...defaultSettings, ...base }
  if (r) { if (r.hb) out.banners = JSON.parse(r.banners || '[]'); if (r.hp) out.promos = JSON.parse(r.promos || '[]') }
  for (const k of ['banners', 'promos']) if (Array.isArray(out[k])) out[k] = out[k].map((b, n) => (isMark(b?.image) || isData(b?.image) ? { ...b, image: `/api/media/s/${k}/${n}?v=${vhash(b.image)}` } : b))
  return out
}

const isTop = (a) => a.role === 'super' || a.role === 'developer' // developer = super + protected account
async function requireAdmin(req, perm) {
  const p = verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''))
  if (!p || p.cid) fail(401, 'Please log in again.')
  const r = await db().execute({ sql: 'SELECT * FROM admins WHERE id=?', args: [p.id] })
  const a = r.rows[0] && mapAdmin(r.rows[0])
  if (!a || a.status !== 'active' || p.k !== fingerprint(r.rows[0].password_hash)) fail(401, 'Please log in again.')
  if (perm === 'super' ? !isTop(a) : perm && !isTop(a) && !a.perms.includes(perm)) fail(403, 'You do not have permission for this.')
  return a
}

async function requireCustomer(req) {
  const p = verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''))
  if (!p || !p.cid) fail(401, 'Please log in again.')
  const r = await db().execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [p.cid] })
  const u = r.rows[0] && { ...mapCustomer(r.rows[0]), photo: r.rows[0].photo || '' }
  if (!u || u.status !== 'active' || p.k !== fingerprint(r.rows[0].password_hash)) fail(401, 'Please log in again.')
  return u
}

const mapAddress = (r) => ({ id: Number(r.id), name: r.name, phone: r.phone, address: r.address, city: r.city, pincode: r.pincode, isDefault: !!Number(r.is_default) })
const MAX_ADDRESSES = 10
// keep one address per customer in sync with an order: update the one they edited, reuse an identical one, or add a new one. It becomes the default.
async function rememberAddress(c, customerId, addressId, a) {
  const now = new Date().toISOString()
  let id = null
  if (addressId) {
    const own = await c.execute({ sql: 'SELECT id FROM addresses WHERE id=? AND customer_id=?', args: [Number(addressId), customerId] })
    if (own.rows[0]) { id = Number(own.rows[0].id); await c.execute({ sql: 'UPDATE addresses SET name=?,phone=?,address=?,city=?,pincode=?,updated=? WHERE id=?', args: [a.name, a.phone, a.address, a.city, a.pincode, now, id] }) }
  }
  if (!id) {
    const same = await c.execute({ sql: 'SELECT id FROM addresses WHERE customer_id=? AND lower(address)=lower(?) AND pincode=? AND phone=?', args: [customerId, a.address, a.pincode, a.phone] })
    if (same.rows[0]) id = Number(same.rows[0].id)
  }
  if (!id) {
    const n = Number((await c.execute({ sql: 'SELECT COUNT(*) n FROM addresses WHERE customer_id=?', args: [customerId] })).rows[0].n)
    if (n >= MAX_ADDRESSES) await c.execute({ sql: 'DELETE FROM addresses WHERE id=(SELECT id FROM addresses WHERE customer_id=? AND is_default=0 ORDER BY id ASC LIMIT 1)', args: [customerId] })
    id = nextId()
    await c.execute({ sql: 'INSERT INTO addresses (id,customer_id,name,phone,address,city,pincode,is_default,created,updated) VALUES (?,?,?,?,?,?,?,0,?,?)', args: [id, customerId, a.name, a.phone, a.address, a.city, a.pincode, now, now] })
  }
  await c.batch([{ sql: 'UPDATE addresses SET is_default=0 WHERE customer_id=?', args: [customerId] }, { sql: 'UPDATE addresses SET is_default=1 WHERE id=?', args: [id] }], 'write')
  return id
}
const customerToken = (id, hash) => sign({ cid: Number(id), k: fingerprint(hash), exp: Date.now() + 14 * 864e5 })
const adminToken = (id, hash) => sign({ id: Number(id), k: fingerprint(hash), exp: Date.now() + 864e5 })
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ORDER_STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
const REVIEW_STATUSES = ['pending', 'approved', 'rejected']
let _lastId = 0
const nextId = () => { const now = Date.now(); _lastId = now > _lastId ? now : _lastId + 1; return _lastId }
// ---- online payments: an order is created first as 'Pending' (stock held), then Razorpay confirms it
const PENDING_MINUTES = 30
const nowIso = () => new Date().toISOString()
// (refunds: admin -> POST /api/admin/transactions/:id/refund, below)
// give back the stock + coupon use of an unpaid order and mark it cancelled (only if it is still pending)
async function cancelUnpaid(c, ordId, reason) {
  const r = await c.execute({ sql: "UPDATE orders SET status='Cancelled', pay_status='failed' WHERE id=? AND status='Pending' AND COALESCE(pay_status,'')='pending'", args: [ordId] })
  if (!r.rowsAffected) return false
  const o = (await c.execute({ sql: 'SELECT items, coupon FROM orders WHERE id=?', args: [ordId] })).rows[0]
  const items = JSON.parse(o?.items || '[]'), per = {}
  items.forEach((i) => { per[i.id] = (per[i.id] || 0) + Number(i.qty) })
  await c.batch([
    ...Object.entries(per).map(([pid, qty]) => ({ sql: 'UPDATE products SET stock = stock + ? WHERE id=?', args: [qty, Number(pid)] })),
    ...(o?.coupon ? [{ sql: 'UPDATE coupons SET used = MAX(0, used - 1) WHERE code=?', args: [o.coupon] }] : []),
    { sql: "UPDATE transactions SET status='failed', error=? WHERE order_id=? AND status='created'", args: [String(reason || 'Payment not completed').slice(0, 200), ordId] },
  ], 'write')
  return true
}
const expireStalePending = async (c) => {
  const cutoff = new Date(Date.now() - PENDING_MINUTES * 60000).toISOString()
  const r = await c.execute({ sql: "SELECT id FROM orders WHERE status='Pending' AND COALESCE(pay_status,'')='pending' AND date < ? LIMIT 20", args: [cutoff] })
  for (const x of r.rows) await cancelUnpaid(c, x.id, 'Payment window expired')
}
// photo URLs for the e-mail thumbnails: absolute https links only (mail apps cannot load relative paths)
async function withMailImages(c, o) {
  try {
    const ids = [...new Set((o.items || []).map((i) => Number(i.id)).filter(Number.isFinite))]
    if (!ids.length) return o
    const r = await c.execute({ sql: `SELECT id, CASE WHEN image LIKE 'https://%' THEN image ELSE '' END AS u FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, args: ids })
    const m = new Map(r.rows.map((x) => [Number(x.id), String(x.u || '')]))
    return { ...o, items: o.items.map((i) => ({ ...i, img: m.get(Number(i.id)) || '' })) }
  } catch { return o }
}
async function markPaid(c, ord, paymentId) {
  let method = ''
  try { method = String((await fetchRzpPayment(paymentId)).method || '') } catch { /* the signature already proved the payment */ }
  let rows = 0
  const cur = (await c.execute({ sql: 'SELECT status, items FROM orders WHERE id=?', args: [ord.id] })).rows[0]
  if (cur?.status === 'Cancelled' && ord.pay_status !== 'paid') {
    // paid after the 30-minute window: the stock was already given back, so take it again (only if it is still there); otherwise refund in full
    const per = {}; JSON.parse(cur.items || '[]').forEach((i) => { per[i.id] = (per[i.id] || 0) + Number(i.qty) })
    const entries = Object.entries(per).map(([pid, qty]) => [Number(pid), qty])
    const enough = entries.map(() => "(SELECT COUNT(*) FROM products WHERE id=? AND stock>=?)=1").join(' AND ') || '1=1'
    const res = await c.batch([
      { sql: `UPDATE orders SET status='Processing', pay_status='paid', rzp_payment_id=? WHERE id=? AND status='Cancelled' AND COALESCE(pay_status,'')<>'paid' AND ${enough}`, args: [paymentId, ord.id, ...entries.flatMap(([pid, qty]) => [pid, qty])] },
      ...entries.map(([pid, qty]) => ({ sql: "UPDATE products SET stock = stock - ? WHERE id=? AND EXISTS (SELECT 1 FROM orders WHERE id=? AND status='Processing' AND rzp_payment_id=?)", args: [qty, pid, ord.id, paymentId] })),
    ], 'write')
    rows = res[0].rowsAffected
    if (!rows) {
      await c.execute({ sql: "UPDATE orders SET pay_status='refunded' WHERE id=?", args: [ord.id] })
      try { const rr = await refundRzpPayment(paymentId, Number(ord.total), { orderId: ord.id, reason: 'Order expired and items sold out' }); await c.execute({ sql: "UPDATE transactions SET status='refunded', refunded=amount, rzp_payment_id=?, method=?, error='Paid after the order expired; items sold out, refunded automatically' WHERE order_id=? AND rzp_order_id=?", args: [paymentId, method, ord.id, ord.rzp_order_id] }); console.warn('auto-refunded late payment', ord.id, rr?.id) }
      catch (e) { console.error('late payment on sold-out order needs a manual refund', ord.id, e.message) }
      return false
    }
  } else {
    const up = await c.execute({ sql: "UPDATE orders SET pay_status='paid', status=CASE WHEN status='Pending' THEN 'Processing' ELSE status END, rzp_payment_id=? WHERE id=? AND COALESCE(pay_status,'')<>'paid'", args: [paymentId, ord.id] })
    rows = up.rowsAffected
  }
  await c.execute({ sql: "UPDATE transactions SET status='paid', rzp_payment_id=?, method=?, paid_at=?, error='' WHERE order_id=? AND rzp_order_id=?", args: [paymentId, method, nowIso(), ord.id, ord.rzp_order_id] })
  if (rows > 0) { // first confirmation of this payment only (the webhook and the browser can both report it)
    let cust = {}, items = []
    try { cust = JSON.parse(ord.customer || '{}'); items = JSON.parse(ord.items || '[]') } catch { /* keep empty */ }
    await sendOrderEmail(await withMailImages(c, { id: ord.id, payment: 'online', total: ord.total, discount: ord.discount, customer: cust, items }))
  }
  return rows > 0
}

// refund (all or part) of a captured payment. The amount is reserved first so a double click can never pay out twice.
// A full refund also cancels the order and puts its items back in stock if they have not shipped.
async function refundPayment(c, me, tx, rawAmount, rawReason) {
  const total = Number(tx.amount), done = Number(tx.refunded || 0), left = Math.round((total - done) * 100) / 100
  const amount = rawAmount === undefined || rawAmount === '' ? left : Math.round(Number(rawAmount) * 100) / 100
  if (!Number.isFinite(amount) || amount <= 0) fail(400, 'Enter a refund amount above 0.')
  if (amount > left) fail(400, left > 0 ? `You can refund at most ₹${left} more on this payment.` : 'This payment is already fully refunded.')
  const reason = String(rawReason || '').trim().slice(0, 200)
  // reserve the amount first so a double click can never refund the same money twice
  const hold = await c.execute({ sql: 'UPDATE transactions SET refunded = COALESCE(refunded,0) + ? WHERE id=? AND COALESCE(refunded,0) + ? <= amount + 0.001', args: [amount, tx.id, amount] })
  if (!hold.rowsAffected) fail(409, 'This payment was just refunded. Refresh and check.')
  let rr
  try { rr = await refundRzpPayment(tx.rzp_payment_id, amount, { orderId: tx.order_id, reason }) }
  catch (e) { await c.execute({ sql: 'UPDATE transactions SET refunded = MAX(0, COALESCE(refunded,0) - ?) WHERE id=?', args: [amount, tx.id] }); fail(502, e.message || 'Razorpay could not process the refund.') }
  const full = done + amount >= total - 0.001
  const cur0 = full ? (await c.execute({ sql: 'SELECT status FROM orders WHERE id=?', args: [tx.order_id] })).rows[0] : null
  const keepOrder = !!cur0 && !['Processing', 'Pending'].includes(cur0.status) // only a Processing order can be cancelled: the money goes back, the order stays as it is
  // a full refund cancels the order; its items go back on the shelf unless they already left (shipped / delivered)
  const ord = full && !keepOrder ? (await c.execute({ sql: 'SELECT status, items, coupon FROM orders WHERE id=?', args: [tx.order_id] })).rows[0] : null
  const restock = ord && ['Processing', 'Packed', 'Pending'].includes(ord.status)
  const per = {}; if (restock) JSON.parse(ord.items || '[]').forEach((i) => { per[i.id] = (per[i.id] || 0) + Number(i.qty) })
  await c.batch([
    { sql: 'INSERT INTO refunds (id,tx_id,order_id,rzp_payment_id,amount,status,reason,by_admin,created) VALUES (?,?,?,?,?,?,?,?,?)', args: [rr.id, tx.id, tx.order_id, tx.rzp_payment_id, amount, String(rr.status || 'processed'), reason, me.email || me.name || '', nowIso()] },
    ...(full ? [{ sql: "UPDATE transactions SET status='refunded' WHERE id=?", args: [tx.id] }, keepOrder ? { sql: "UPDATE orders SET pay_status='refunded' WHERE id=?", args: [tx.order_id] } : { sql: "UPDATE orders SET pay_status='refunded', status='Cancelled' WHERE id=?", args: [tx.order_id] }, ...Object.entries(per).map(([pid, qty]) => ({ sql: 'UPDATE products SET stock = stock + ? WHERE id=?', args: [qty, Number(pid)] })), ...(restock && ord.coupon ? [{ sql: 'UPDATE coupons SET used = MAX(0, used - 1) WHERE code=?', args: [ord.coupon] }] : [])] : []),
  ], 'write')
  if (full && _mem.cat) _mem.cat.t = Math.min(_mem.cat.t, Date.now() - 10000)
  return { ok: true, refundId: rr.id, amount, full, cancelled: !!ord }
}

const orderId = () => 'PT' + String(crypto.randomInt(1e8, 1e9))
const publicOrder = (o) => ({ id: o.id, date: o.date, status: o.status, payment: o.payment, total: o.total, discount: o.discount, items: o.items, tracking: o.tracking, payStatus: o.payStatus, refunded: o.refunded || 0, gifts: Array.isArray(o.customer?.giftPicks) ? o.customer.giftPicks : [], giftWrap: !!o.customer?.giftWrap })
// orders -> public shape, with how much of each online payment has been refunded
async function publicOrders(c, rows) {
  const list = rows.map(mapOrder)
  const online = list.filter((o) => o.payment === 'online').map((o) => o.id)
  const sums = {}
  if (online.length) {
    // a handful of orders: look them up by id; a whole admin list: one grouped scan (no giant IN list)
    const q = online.length <= 200
      ? { sql: `SELECT order_id, SUM(COALESCE(refunded,0)) r FROM transactions WHERE order_id IN (${online.map(() => '?').join(',')}) GROUP BY order_id`, args: online }
      : { sql: 'SELECT order_id, SUM(COALESCE(refunded,0)) r FROM transactions GROUP BY order_id', args: [] }
    ;(await c.execute(q)).rows.forEach((x) => { sums[x.order_id] = Number(x.r) })
  }
  return list.map((o) => ({ ...o, refunded: sums[o.id] || 0 }))
}

// ---- resilience: a slow or failing database must never hang or crash the site
const MAX_INFLIGHT = () => Number(process.env.MAX_INFLIGHT || 600) // requests being worked on at once, per instance (cached hot paths are exempt)
const REQ_TIMEOUT = () => Number(process.env.REQ_TIMEOUT_MS || 25000)
let _inflight = 0
const busy = (res, code, msg) => { if (res.headersSent) return; res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Retry-After', '2'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ error: msg })) }
export default async function handler(req, res) {
  // never shed: memory-served hot paths, and placing an order (the most valuable request). Browsing/search/lookup requests are shed first.
  const cheap = /^\/api\/(health|catalog|media\/|seo|sitemap|robots)/.test(String(req.url || '')) || (req.method === 'POST' && /^\/api\/orders(\?|$)/.test(String(req.url || '')))
  if (!cheap && _inflight >= MAX_INFLIGHT()) return busy(res, 503, 'We are very busy right now. Please try again in a moment.')
  if (!cheap) _inflight++ // orders and memory-served paths have their own lane: a queue of slow orders must never crowd out browsing
  let timer
  try {
    await Promise.race([route(req, res), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('__timeout')), REQ_TIMEOUT()) })])
  } catch (e) {
    if (e?.message === '__timeout') busy(res, 504, 'This is taking longer than usual. Please try again.')
    else { console.error(e); busy(res, 500, 'Something went wrong. Please try again.') }
  } finally { clearTimeout(timer); if (!cheap) _inflight-- }
}

async function route(req, res) {
  try {
    await ensure()
    const url = new URL(req.url, 'http://x')
    const seg = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
    { // Vercel rewrites for /robots.txt, /sitemap.xml and crawler page requests arrive as ?seo=robots|sitemap|page&p=/the/page
      const q = url.searchParams.get('seo')
      if (q === 'robots' || q === 'sitemap') seg.splice(0, seg.length, q)
      else if (q === 'page') seg.splice(0, seg.length, 'seo', ...String(url.searchParams.get('p') || '/').split('/').filter(Boolean))
    }
    const m = req.method
    let body = m === 'GET' || m === 'DELETE' ? {} : await readBody(req, seg[0] === 'admin' ? 8e6 : 262144)
    const c = db()
    const key = seg.join('/')

    // ---------- abuse protection (shared across serverless instances; 429 + Retry-After)
    {
      const who = ip(req)
      const RULES = [
        ['POST', /^orders$/, 'order', 8, 600], ['GET', /^orders\/track$/, 'track', 20, 600], ['POST', /^orders\/lookup$/, 'lookup', 30, 600],
        ['POST', /^reviews$/, 'review', 5, 3600], ['POST', /^subscribe$/, 'sub', 6, 3600],
        ['POST', /^coupons\/validate$/, 'coupon', 40, 600], ['POST', /^payments\//, 'pay', 80, 600], ['POST', /^customer\/signup$/, 'signup', 8, 3600], ['POST', /^customer\/login$/, 'clogin', 30, 900], ['POST', /^customer\/google$/, 'cgoogle', 30, 900], ['POST', /^admin\/(login|setup)$/, 'alogin', 30, 900],
        ['*', /^customer\//, 'cust', 120, 600],
      ]
      let hit = null
      for (const [mm, re, name, max, win] of RULES) { if ((mm === '*' || mm === m) && re.test(key) && !(name === 'cust' && ['signup', 'login'].some((x) => key.endsWith(x)))) { hit = [name, max, win]; break } }
      if (!hit && seg[0] === 'admin' && m !== 'GET') hit = ['awrite', 300, 600]
      // cheap reads of your own account use the in-memory counter (no database round trip); writes use the shared limiter
      let rl = hit ? ((hit[0] === 'cust' && m === 'GET') || hit[0] === 'order' ? softLimit(`${hit[0]}:${who}`, hit[0] === 'order' ? hit[1] : 300, 600) : await sharedLimit(c, `${hit[0]}:${who}`, hit[1], hit[2])) : null
      if (rl?.ok !== false && m === 'GET' && (key === 'products' || key === 'catalog' || key === 'posts')) rl = softLimit(`read:${who}`, key === 'products' ? 120 : 240, 60)
      if (rl && !rl.ok) { res.setHeader('Retry-After', String(rl.retry)); return send(res, 429, { error: 'Too many requests. Please wait a moment and try again.' }) }
    }

    // ---------- public
    if (m === 'GET' && key === 'health') return send(res, 200, { ok: true })
    // ---------- SEO: robots.txt, sitemap.xml and per-page tags in the first HTML (Vercel rewrites these URLs here)
    if (m === 'GET' && key === 'robots') { res.statusCode = 200; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600'); return res.end(robotsTxt(siteBase(req))) }
    if (m === 'GET' && key === 'sitemap') {
      const base = siteBase(req)
      const ck = 'seo:sitemap:' + base
      let hit = _mem.lists.get(ck)
      if (!hit || Date.now() - hit.t > 300000) {
        const [ps, cs, bs] = await Promise.all([
          c.execute("SELECT p.handle FROM products p JOIN categories c ON c.slug=p.category WHERE p.status='active' AND c.status='active' ORDER BY p.id DESC"),
          c.execute("SELECT slug FROM categories WHERE status='active' ORDER BY position"),
          c.execute("SELECT slug, date FROM posts WHERE status='published' ORDER BY date DESC").catch(() => ({ rows: [] })),
        ])
        const entries = [
          { path: '/', freq: 'daily', priority: '1.0' },
          ...['all', 'new-arrivals', 'best-sellers', 'gift-picks'].map((x) => ({ path: '/collections/' + x, freq: 'daily', priority: '0.8' })),
          ...cs.rows.map((r) => ({ path: '/collections/' + encodeURIComponent(r.slug), freq: 'weekly', priority: '0.8' })),
          ...ps.rows.map((r) => ({ path: '/products/' + encodeURIComponent(r.handle), freq: 'weekly', priority: '0.7' })),
          { path: '/blog', freq: 'weekly', priority: '0.5' },
          ...bs.rows.map((r) => ({ path: '/blog/' + encodeURIComponent(r.slug), lastmod: r.date, freq: 'monthly', priority: '0.5' })),
          ...['/about', '/contact', '/faq', '/policies/shipping', '/policies/returns', '/policies/privacy', '/policies/terms'].map((x) => ({ path: x, freq: 'yearly', priority: '0.3' })),
        ]
        hit = { t: Date.now(), body: sitemapXml(base, entries) }; _mem.lists.set(ck, hit)
      }
      res.statusCode = 200; res.setHeader('Content-Type', 'application/xml; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600'); return res.end(hit.body)
    }
    if (m === 'GET' && seg[0] === 'seo') {
      const base = siteBase(req)
      const path = '/' + seg.slice(1).map((x) => decodeURIComponent(x)).join('/')
      const ck = 'seo:' + base + path
      let hit = _mem.lists.get(ck)
      if (!hit || Date.now() - hit.t > 120000) {
        let tpl = _mem.tpl
        if (!tpl || Date.now() - tpl.t > 300000) {
          try { const r = await fetch(originBase(req) + '/index.html', { signal: AbortSignal.timeout(4000), headers: { 'x-seo-fetch': '1' } }); const txt = await r.text(); if (r.ok && /<div id="root"/.test(txt)) tpl = _mem.tpl = { t: Date.now(), html: txt } } catch { /* keep the last good copy */ }
        }
        if (!tpl) { res.statusCode = 503; res.setHeader('Retry-After', '5'); res.setHeader('Content-Type', 'text/plain'); return res.end('Please try again in a moment.') }
        const settings = await getSettings(false)
        const ctx = { path, base, settings }
        let mm
        if ((mm = /^\/products\/([^/]+)$/.exec(path))) {
          const r = await c.execute({ sql: `SELECT ${PRODUCT_COLS} FROM products WHERE handle=? AND status='active'`, args: [mm[1]] })
          if (r.rows[0]) {
            const prod = slimProduct(mapProduct(r.rows[0]))
            const [cat, rv] = await Promise.all([c.execute({ sql: `SELECT ${CATEGORY_COLS} FROM categories WHERE slug=? AND status='active'`, args: [prod.category] }), c.execute({ sql: "SELECT COUNT(*) n, AVG(rating) a FROM reviews WHERE product_id=? AND status='approved'", args: [prod.id] })])
            if (cat.rows[0]) { ctx.product = prod; ctx.category = mapCategory(cat.rows[0]); ctx.rating = { n: Number(rv.rows[0]?.n || 0), avg: Number(rv.rows[0]?.a || 0) } }
          }
        } else if ((mm = /^\/collections\/([^/]+)$/.exec(path))) {
          const slug = mm[1]
          const filter = { all: '', 'new-arrivals': 'AND fresh=1', 'best-sellers': 'AND bestseller=1', 'gift-picks': 'AND gift=1' }[slug]
          if (filter === undefined) { const r = await c.execute({ sql: `SELECT ${CATEGORY_COLS} FROM categories WHERE slug=? AND status='active'`, args: [slug] }); if (r.rows[0]) ctx.category = slimCategory(mapCategory(r.rows[0])) }
          if (filter !== undefined || ctx.category) { const pr = await c.execute(filter !== undefined ? `SELECT handle,name FROM products WHERE status='active' ${filter} ORDER BY id DESC LIMIT 24` : { sql: "SELECT handle,name FROM products WHERE status='active' AND category=? ORDER BY id DESC LIMIT 24", args: [slug] }); ctx.products = pr.rows.map((x) => ({ handle: x.handle, name: x.name })) }
        } else if ((mm = /^\/blog\/([^/]+)$/.exec(path))) {
          const r = await c.execute({ sql: "SELECT * FROM posts WHERE status='published' AND slug=?", args: [mm[1]] })
          ctx.post = r.rows[0] ? slimPost(mapPost(r.rows[0])) : null
        }
        const meta = metaFor(ctx)
        hit = { t: Date.now(), status: meta.status, body: injectHead(tpl.html, meta, noscriptBody(meta)) }
        _mem.lists.set(ck, hit)
      }
      res.statusCode = hit.status || 200
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600')
      return res.end(hit.body)
    }
    if (m === 'GET' && key === 'free-gifts') {
      // the list carries small /api/media/g links (cached for a year, versioned) instead of the photos themselves, and is cached at the edge for 30 s
      const r = await c.execute(FREE_GIFTS_SQL)
      return sendCached(res, { gifts: mapGifts(r.rows) }, 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
    }
    if (m === 'GET' && key === 'catalog') {
      if (_mem.cat && Date.now() - _mem.cat.t < 15000) return serveCatalog(req, res, _mem.cat)
      // many shoppers asking at the same moment share ONE rebuild instead of each hitting the database
      if (!_mem.catP) _mem.catP = (async () => {
        const [cats, prods, revs, settings, gifts] = await Promise.all([c.execute(`SELECT ${CATEGORY_COLS} FROM categories WHERE status='active' ORDER BY position`), c.execute(`SELECT ${PRODUCT_COLS} FROM products WHERE status='active'`), c.execute("SELECT * FROM reviews WHERE status='approved' ORDER BY date DESC"), getCatalogSettings(), c.execute(FREE_GIFTS_SQL).catch(() => ({ rows: [] }))])
        { const body = JSON.stringify({ categories: cats.rows.map(mapCategory).map(slimCategory), products: prods.rows.map(mapProduct).map(slimProduct), reviews: revs.rows.map(mapReview), settings, freeGifts: mapGifts(gifts.rows) }); const buf = Buffer.from(body); const entry = (_mem.catStale = globalThis.__ptMem.cat = { t: Date.now(), body: buf, gz: zlib.gzipSync(buf, { level: 6 }), etag: '"' + crypto.createHash('md5').update(buf).digest('hex').slice(0, 16) + '"' }); return entry }
      })().finally(() => { _mem.catP = null })
      try { return serveCatalog(req, res, await _mem.catP) } catch (e) { if (_mem.catStale) { res.setHeader('X-Stale', '1'); return serveCatalog(req, res, _mem.catStale) } throw e } // database trouble: keep serving the last good catalog
    }
    if (m === 'GET' && key === 'products') {
      // server-side paging, search, filter and sort; every parameter is validated and bounded
      const q = url.searchParams
      const page = Math.min(10000, Math.max(1, Math.floor(Number(q.get('page'))) || 1))
      const limit = Math.min(48, Math.max(1, Math.floor(Number(q.get('limit'))) || 24))
      const SORT = { newest: 'id DESC', 'price-asc': 'price ASC, id ASC', 'price-desc': 'price DESC, id ASC', name: 'name COLLATE NOCASE ASC, id ASC', popular: 'popular DESC, id DESC' }
      const sortKey = q.get('sort') || 'newest'
      if (!SORT[sortKey]) fail(400, 'Unknown sort option.')
      const where = ["status='active'"], args = []
      const cat = q.get('category')
      if (cat) { if (!/^[a-z0-9-]{1,80}$/.test(cat)) fail(400, 'Invalid category.'); where.push('category=?'); args.push(cat) }
      const term = String(q.get('q') || '').trim().slice(0, 60)
      if (term) { const esc = term.toLowerCase().replace(/[\\%_]/g, (ch) => '\\' + ch); where.push("(lower(name) LIKE ? ESCAPE '\\' OR lower(description) LIKE ? ESCAPE '\\')"); args.push(`%${esc}%`, `%${esc}%`) }
      for (const [k, col, op] of [['min', 'price', '>='], ['max', 'price', '<=']]) { if (q.get(k) !== null && q.get(k) !== '') { const n = Number(q.get(k)); if (!Number.isFinite(n) || n < 0 || n > 1e7) fail(400, `Invalid ${k} price.`); where.push(`${col} ${op} ?`); args.push(n) } }
      const W = where.join(' AND ')
      // identical page requests (very common at peak) are answered from a short shared cache; a burst shares one database round trip
      const ck = 'L' + url.search
      const hitL = _mem.lists.get(ck)
      if (hitL && Date.now() - hitL.t < 8000) { res.statusCode = 200; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=60'); return res.end(hitL.body) }
      // step 1: only the ids of this page (light query, no photo columns); step 2: full details for just those rows
      const [tot, idRows] = await Promise.all([c.execute({ sql: `SELECT COUNT(*) n FROM products WHERE ${W}`, args }), c.execute({ sql: `SELECT id FROM products WHERE ${W} ORDER BY ${SORT[sortKey]} LIMIT ? OFFSET ?`, args: [...args, limit, (page - 1) * limit] })])
      const ids = idRows.rows.map((r) => Number(r.id))
      const full = ids.length ? await c.execute({ sql: `SELECT ${PRODUCT_COLS} FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, args: ids }) : { rows: [] }
      const byIdL = new Map(full.rows.map((r) => [Number(r.id), r]))
      const total = Number(tot.rows[0].n)
      return sendCached(res, { items: ids.map((id) => byIdL.get(id)).filter(Boolean).map(mapProduct).map(slimProduct), total, page, pages: Math.max(1, Math.ceil(total / limit)), limit }, 'public, max-age=0, s-maxage=15, stale-while-revalidate=60', (body) => { if (_mem.lists.size > 400) _mem.lists.clear(); _mem.lists.set(ck, { t: Date.now(), body }) })
    }
    if (m === 'GET' && key === 'posts') {
      const r = await c.execute("SELECT * FROM posts WHERE status='published' ORDER BY date DESC, id DESC")
      return sendCached(res, { posts: r.rows.map(mapPost).map(slimPost) }, 'public, max-age=0, s-maxage=5, stale-while-revalidate=30')
    }
    if (m === 'GET' && seg[0] === 'media' && seg.length >= 3) {
      if (_mem.media.has(seg.slice(1).join('/'))) return sendDataUri(res, '', seg.slice(1).join('/'))
      if (seg[1] === 'b') { const r = await c.execute({ sql: 'SELECT image FROM posts WHERE id=? AND status=\'published\'', args: [Number(seg[2])] }); return sendDataUri(res, r.rows[0]?.image, 'b/' + seg[2]) }
      if (seg[1] === 's' && (seg[2] === 'banners' || seg[2] === 'promos') && seg.length === 4) { const st = await getSettings(); return sendDataUri(res, st[seg[2]]?.[Number(seg[3])]?.image, 's/' + seg[2] + '/' + seg[3]) }
      if (seg[1] === 'g') { const r = await c.execute({ sql: 'SELECT image FROM free_gifts WHERE id=?', args: [Number(seg[2])] }); return sendDataUri(res, r.rows[0]?.image, 'g/' + seg[2] + '/' + (url.searchParams.get('v') || '')) }
      if (seg[1] === 'c') { const r = await c.execute({ sql: 'SELECT image FROM categories WHERE slug=?', args: [seg[2]] }); return sendDataUri(res, r.rows[0]?.image, 'c/' + seg[2]) }
      if (seg[1] === 'p' && seg.length === 4) {
        const r = await c.execute({ sql: 'SELECT image, images FROM products WHERE id=?', args: [Number(seg[2])] })
        if (!r.rows[0]) { res.statusCode = 404; return res.end() }
        const row = mapProduct(r.rows[0])
        return sendDataUri(res, seg[3] === 'i' ? row.image : row.images?.[Number(seg[3])], 'p/' + seg[2] + '/' + seg[3])
      }
    }
    if (m === 'GET' && key === 'payments/config') return send(res, 200, { online: rzpEnabled() && await onlineSwitch(c) })
    if (m === 'POST' && key === 'payments/verify') {
      const ordId = String(body.orderId || ''), rid = String(body.razorpay_order_id || ''), pid = String(body.razorpay_payment_id || '')
      const ord = (await c.execute({ sql: 'SELECT * FROM orders WHERE id=? AND rzp_order_id=?', args: [ordId, rid] })).rows[0]
      if (!ord || !verifyPaymentSignature(rid, pid, String(body.razorpay_signature || ''))) fail(400, 'We could not verify this payment. If money was deducted it will be refunded.')
      await markPaid(c, ord, pid)
      return send(res, 200, { ok: true, order: publicOrder((await publicOrders(c, (await c.execute({ sql: 'SELECT * FROM orders WHERE id=?', args: [ordId] })).rows))[0]) })
    }
    if (m === 'POST' && key === 'payments/fail') {
      const ordId = String(body.orderId || ''), rid = String(body.razorpay_order_id || '')
      const ord = (await c.execute({ sql: 'SELECT id FROM orders WHERE id=? AND rzp_order_id=?', args: [ordId, rid] })).rows[0]
      if (ord) await cancelUnpaid(c, ordId, String(body.reason || 'Payment cancelled'))
      return send(res, 200, { ok: true })
    }
    if (m === 'POST' && key === 'payments/webhook') {
      // Razorpay -> us (set the same secret in RAZORPAY_WEBHOOK_SECRET): confirms payments even if the customer closed the tab
      const raw = req.rawBody || ''
      if (!verifyWebhookSignature(raw, String(req.headers['x-razorpay-signature'] || ''))) fail(400, 'Bad signature.')
      const pay = body?.payload?.payment?.entity
      if (body.event === 'payment.captured' && pay?.order_id && pay?.id) {
        const ord = (await c.execute({ sql: 'SELECT * FROM orders WHERE rzp_order_id=?', args: [pay.order_id] })).rows[0]
        if (ord) await markPaid(c, ord, pay.id)
      }
      return send(res, 200, { ok: true })
    }
    if (m === 'POST' && key === 'coupons/validate') {
      const code = String(body.code || '').trim().toUpperCase()
      if (!/^[A-Z0-9_-]{1,20}$/.test(code)) fail(400, 'That discount code looks invalid.')
      const cr = (await c.execute({ sql: 'SELECT * FROM coupons WHERE code=?', args: [code] })).rows[0]
      const cp = cr ? mapCoupon(cr) : null
      const r = couponDiscount(cp, Math.max(0, Number(body.subtotal) || 0))
      if (!r.ok) fail(400, r.error)
      return send(res, 200, { code, discount: r.discount, label: couponLabel(cp) })
    }
    if (m === 'POST' && key === 'subscribe') {
      const email = String(body.email || '').trim().toLowerCase()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) fail(400, 'Please enter a valid email address.')
      await c.execute({ sql: 'INSERT OR IGNORE INTO subscribers (email,date,source) VALUES (?,?,?)', args: [email, new Date().toISOString(), String(body.source || 'footer').slice(0, 20)] })
      return send(res, 201, { ok: true })
    }
    if (m === 'POST' && key === 'reviews') {
      const { productId, name, rating, text } = body
      if (!productId || !name || !text) fail(400, 'Name and review text are required.')
      if (!(await c.execute({ sql: 'SELECT 1 FROM products WHERE id=?', args: [Number(productId)] })).rows.length) fail(404, 'That product does not exist.')
      await c.execute({ sql: 'INSERT INTO reviews (id,product_id,name,rating,text,date,status) VALUES (?,?,?,?,?,?,?)', args: [nextId(), Number(productId), String(name).trim().slice(0, 60), Math.min(5, Math.max(1, Math.round(Number(rating) || 5))), String(text).trim().slice(0, 1000), new Date().toISOString(), 'pending'] })
      return send(res, 201, { ok: true })
    }
    if (m === 'POST' && key === 'orders') {
      if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Invalid order.')
      const { payment = '', code = '' } = body
      const items = Array.isArray(body.items) ? body.items : []
      const idem = /^[A-Za-z0-9_-]{8,64}$/.test(String(req.headers['idempotency-key'] || body.idempotencyKey || '')) ? String(req.headers['idempotency-key'] || body.idempotencyKey) : null
      // (a repeated idempotency key is caught by the unique index when the order is written: the whole write rolls back and the first order is returned)
      // never trust the browser: re-validate every field and keep only the whitelisted, cleaned values
      const v = validateCheckout({ customer: body.customer && typeof body.customer === 'object' ? body.customer : {}, payment, code })
      if (!v.ok) fail(422, Object.values(v.errors)[0], v.errors)
      let customer = v.customer
      if (/^Bearer\s+\S/i.test(req.headers.authorization || '')) { try { customer = { ...customer, customerId: (await requireCustomer(req)).id } } catch { /* guest order */ } }
      if (items.length > 50) fail(400, 'Too many items in one order.')
      if (!items.length) fail(400, 'Your cart is empty.')
      const settings = await getSettings(false)
      if (payment === 'cod' && !settings.codEnabled) fail(400, 'Cash on delivery is not available.')
      if (payment === 'online' && !(rzpEnabled() && await onlineSwitch(c))) fail(400, 'Online payment is not available right now.')
      const staleDone = payment === 'online' ? expireStalePending(c).catch((e) => console.error('stale sweep failed', e)) : null // runs while we read the products; awaited before the stock write so freed stock counts
      const merged = new Map()
      for (const i of items) {
        const pid = Number(i?.id)
        const qty = Math.floor(Number(i?.qty))
        if (!Number.isFinite(qty) || qty < 1 || qty > 99) fail(400, 'Each item quantity must be between 1 and 99.')
        if (!Number.isFinite(pid)) fail(400, 'Some items are no longer available.')
        const color = String(i?.color ?? '').slice(0, 200)
        const mk = pid + '|' + color
        const cur = merged.get(mk)
        merged.set(mk, { pid, color, qty: (cur?.qty || 0) + qty })
      }
      const ids = [...new Set([...merged.values()].map((m) => m.pid))]
      const crP = String(code || '').trim() ? c.execute({ sql: 'SELECT * FROM coupons WHERE code=?', args: [String(code).trim().toUpperCase()] }) : null // fetched alongside the products
      if (crP) crP.catch(() => {})
      const pr = await c.execute({ sql: `SELECT id,handle,name,category,price,mrp,stock,colors,options,status FROM products WHERE status='active' AND id IN (${ids.map(() => '?').join(',')})`, args: ids })
      const byId = Object.fromEntries(pr.rows.map((r) => [Number(r.id), mapProduct(r)]))
      const lines = [...merged.values()].map((m) => ({ p: byId[m.pid], qty: m.qty, color: m.color }))
      if (lines.some((l) => !l.p)) fail(400, 'Some items are no longer available.')
      for (const l of lines) {
        l.color = checkVariant(l.p, l.color)
      }
      const perProduct = {}
      lines.forEach((l) => { perProduct[l.p.id] = (perProduct[l.p.id] || 0) + l.qty })
      const short = lines.find((l) => l.p.stock < perProduct[l.p.id])
      if (short) fail(400, `Only ${short.p.stock} left of ${short.p.name}.`)
      const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0)
      let discount = 0
      const usedCode = String(code || '').trim().toUpperCase()
      if (usedCode) {
        const cr = (await crP).rows[0]
        const cd = couponDiscount(cr ? mapCoupon(cr) : null, subtotal)
        if (!cd.ok) fail(400, cd.error)
        discount = cd.discount
      }
      const freeShip = Math.max(0, Number(settings.freeShip) || 0)
      const shipFee = Math.max(0, Number(settings.shipFee) || 0)
      const ship = subtotal >= freeShip ? 0 : shipFee
      if (!(subtotal - discount + ship > 0)) fail(400, 'This order total is not valid. Please review your cart.')
      // free gifts: ₹499 -> 1, ₹999 -> 2, ₹1499 -> 3 (order value incl. shipping); the picks must be active free gifts (admin > Free gifts) and are kept with the customer details
      const giftN = [499, 999, 1499].filter((n) => subtotal + ship >= n).length
      const wantG = [...new Set((Array.isArray(body.gifts) ? body.gifts : []).map(Number).filter(Number.isFinite))].slice(0, giftN)
      if (wantG.length) {
        const gr = await c.execute({ sql: `SELECT id,name,image FROM free_gifts WHERE active=1 AND id IN (${wantG.map(() => '?').join(',')})`, args: wantG })
        customer = { ...customer, giftPicks: gr.rows.map((r) => ({ id: Number(r.id), name: String(r.name), ...(r.image ? { v: vhash(String(r.image)) } : {}) })) }
      }
      if (body.giftWrap === true) customer = { ...customer, giftWrap: true } // the customer asked for the parcel to be gift wrapped
      const order = { id: orderId(), date: new Date().toISOString(), status: payment === 'online' ? 'Pending' : 'Processing', payment, total: subtotal - discount + ship, discount, customer, items: lines.map((l) => ({ id: l.p.id, name: l.p.name, qty: l.qty, price: l.p.price, ...(l.color ? { color: l.color } : {}) })), tracking: {} }
      // the full name they gave at checkout becomes their account name
      // these two small writes run alongside the order write instead of before it (faster checkout); awaited before we answer
      const extras = customer.customerId ? [
        c.execute({ sql: 'UPDATE customers SET name=? WHERE id=? AND name<>?', args: [customer.name, customer.customerId, customer.name] }).catch((e) => console.error('name update failed', e)),
        rememberAddress(c, customer.customerId, body.addressId, { name: customer.name, phone: customer.phone, address: customer.address, city: customer.city, pincode: customer.pincode }).catch((e) => console.error('address save failed', e)),
      ] : []
      if (staleDone) await staleDone
      // Atomic: one batch = one database transaction. The order row is inserted ONLY IF every product still has enough
      // stock at that very moment, and stock is decremented only when that order row exists. Two simultaneous buyers can
      // therefore never both take the last unit (the stock check and the write are not separated by any gap).
      const entries = Object.entries(perProduct).map(([pid, qty]) => [Number(pid), qty])
      // online: ask Razorpay for the payment order at the same time as the database write (saves a full round trip); if the stock check fails the unused Razorpay order is simply never paid
      const rzpP = order.payment === 'online' ? createRzpOrder(order.id, order.total, { orderId: order.id }).then((v) => ({ v }), (e) => ({ e })) : null
      const couponOk = usedCode && discount ? " AND (SELECT COUNT(*) FROM coupons WHERE code=? AND active=1 AND (usage_limit<=0 OR used<usage_limit))=1" : '' // the coupon's use limit is checked in the same write, so two buyers cannot both take the last use
      const enough = entries.map(() => "(SELECT COUNT(*) FROM products WHERE id=? AND status='active' AND stock>=?)=1").join(' AND ') + couponOk
      const ordArgs = [order.id, order.date, order.status, order.payment, order.total, order.discount, JSON.stringify(customer), JSON.stringify(order.items), '{}', idem, payment === 'online' ? 'pending' : 'cod', usedCode && discount ? usedCode : null]
      let results
      try {
        results = await c.batch([
          { sql: `INSERT INTO orders (id,date,status,payment,total,discount,customer,items,tracking,idem_key,pay_status,coupon) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE ${enough}`, args: [...ordArgs, ...entries.flatMap(([pid, qty]) => [pid, qty]), ...(couponOk ? [usedCode] : [])] },
          ...entries.map(([pid, qty]) => ({ sql: 'UPDATE products SET stock = stock - ? WHERE id=? AND EXISTS (SELECT 1 FROM orders WHERE id=?)', args: [qty, pid, order.id] })),
          ...(usedCode && discount ? [{ sql: 'UPDATE coupons SET used = used + 1 WHERE code=? AND EXISTS (SELECT 1 FROM orders WHERE id=?)', args: [usedCode, order.id] }] : []),
        ], 'write')
      } catch (e) {
        if (idem && /UNIQUE|constraint/i.test(String(e?.message))) { const dupe = await c.execute({ sql: 'SELECT * FROM orders WHERE idem_key=?', args: [idem] }); if (dupe.rows[0]) return send(res, 200, publicOrder(mapOrder(dupe.rows[0]))) }
        throw e
      }
      await Promise.all(extras)
      if (!results[0].rowsAffected) fail(409, 'Sorry, an item in your order just sold out, or your discount code was just fully used. Please review your cart.')
      // the catalog cache is NOT cleared per order (that would rebuild the 1 MB catalog on every sale at peak); stock shown may lag up to 15s, the real check happens above
      if (_mem.cat) _mem.cat.t = Math.min(_mem.cat.t, Date.now() - 10000) // let it refresh within ~5s instead
      if (order.payment === 'online') {
        try {
          const got = await rzpP; if (got.e) throw got.e
          const ro = got.v
          await c.batch([
            { sql: 'UPDATE orders SET rzp_order_id=? WHERE id=?', args: [ro.id, order.id] },
            { sql: "INSERT INTO transactions (id,order_id,rzp_order_id,amount,currency,status,created) VALUES (?,?,?,?,?,'created',?)", args: [ro.id, order.id, ro.id, order.total, 'INR', nowIso()] },
          ], 'write')
          return send(res, 201, { ...publicOrder(order), pay: { keyId: rzpKeyId(), rzpOrderId: ro.id, amount: ro.amount, currency: ro.currency } })
        } catch (e) {
          await cancelUnpaid(c, order.id, 'Could not start payment')
          fail(502, 'We could not start the payment. Please try again in a moment.')
        }
      }
      await sendOrderEmail(await withMailImages(c, { ...order, shipping: ship })) // cash on delivery: confirmed right away (online orders are e-mailed once the payment is confirmed)
      return send(res, 201, publicOrder(order))
    }
    if (m === 'GET' && key === 'orders/track') {
      const r = await c.execute({ sql: 'SELECT * FROM orders WHERE id=?', args: [String(url.searchParams.get('id') || '').replace('#', '').toUpperCase()] })
      return r.rows[0] ? send(res, 200, publicOrder((await publicOrders(c, [r.rows[0]]))[0])) : send(res, 404, { error: 'Order not found' })
    }
    if (m === 'POST' && key === 'orders/lookup') {
      const ids = (body.ids || []).slice(0, 50).map(String)
      if (!ids.length) return send(res, 200, { orders: [] })
      const r = await c.execute({ sql: `SELECT * FROM orders WHERE COALESCE(pay_status,'')<>'failed' AND id IN (${ids.map(() => '?').join(',')})`, args: ids })
      return send(res, 200, { orders: (await publicOrders(c, r.rows)).map(publicOrder) })
    }

    // ---------- customer accounts
    if (m === 'POST' && key === 'customer/signup') {
      const name = String(body.name || '').trim().slice(0, 80), email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '')
      if (!name) fail(400, 'Please enter your name.')
      if (!EMAIL_RE.test(email)) fail(400, 'Please enter a valid email address.')
      { const w = weakPassword(password, 8); if (w) fail(400, w) }
      const id = Date.now()
      try { await c.execute({ sql: 'INSERT INTO customers (id,name,email,phone,password_hash,status,created) VALUES (?,?,?,?,?,?,?)', args: [id, name, email, String(body.phone || '').slice(0, 20), hashPassword(password), 'active', new Date().toISOString()] }) } catch (e) { if (/UNIQUE|constraint/i.test(String(e?.message))) fail(409, 'An account with this email already exists. Please log in.'); throw e }
      const row = (await c.execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [id] })).rows[0]
      return send(res, 201, { token: customerToken(id, row.password_hash), customer: mapCustomer(row) })
    }
    // Google sign-in (optional): needs GOOGLE_CLIENT_ID. The browser gets a Google ID token; we verify it with Google and log in / create the customer.
    if (m === 'GET' && key === 'customer/google-config') return send(res, 200, { clientId: (process.env.GOOGLE_CLIENT_ID || '').trim() })
    if (m === 'POST' && key === 'customer/google') {
      const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim()
      if (!clientId) fail(503, 'Google sign-in is not set up.')
      const cred = String(body.credential || '')
      if (!cred || cred.length > 4000) fail(400, 'Google sign-in failed. Please try again.')
      let info
      info = await verifyGoogleIdToken(cred, clientId) // checked locally with Google's cached public keys (no network round trip)
      if (!info) try { const gr = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(cred), { signal: AbortSignal.timeout(8000) }); info = gr.ok ? await gr.json() : null } catch { info = null }
      if (!info || info.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss) || String(info.email_verified) !== 'true' || !info.email || Number(info.exp) * 1000 < Date.now()) fail(401, 'Google sign-in failed. Please try again.')
      const email = String(info.email).toLowerCase()
      let row = (await c.execute({ sql: 'SELECT * FROM customers WHERE email=?', args: [email] })).rows[0]
      if (row && row.status !== 'active') fail(403, 'This account is inactive. Please contact support.')
      if (row && Number(row.verified) !== 1) {
        // This email was registered with a password but never proven (anyone can type someone else's address). Google has now proven who owns it,
        // so drop whatever password was set (it may belong to an impostor); every older session dies with it.
        await c.execute({ sql: 'UPDATE customers SET password_hash=?, verified=1 WHERE id=?', args: [hashPassword(crypto.randomBytes(24).toString('hex')), row.id] })
        row = (await c.execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [row.id] })).rows[0]
      }
      if (!row) {
        const id = Date.now()
        try { await c.execute({ sql: 'INSERT INTO customers (id,name,email,phone,password_hash,status,created,verified) VALUES (?,?,?,?,?,?,?,1)', args: [id, String(info.name || email.split('@')[0]).trim().slice(0, 80), email, '', hashPassword(crypto.randomBytes(24).toString('hex')), 'active', new Date().toISOString()] }) } catch (e) { if (!/UNIQUE|constraint/i.test(String(e?.message))) throw e }
        row = (await c.execute({ sql: 'SELECT * FROM customers WHERE email=?', args: [email] })).rows[0]
      }
      return send(res, 200, { token: customerToken(row.id, row.password_hash), customer: { ...mapCustomer(row), photo: row.photo || '' } })
    }
    if (m === 'POST' && key === 'customer/login') {
      const em = String(body.email || '').trim().toLowerCase()
      const tk = 'c:' + em, ipk = 'ci:' + ip(req)
      if (throttled(tk) || throttled(ipk) || await lockedDb(c, 'lf:' + tk)) fail(429, 'Too many attempts. Please wait a few minutes and try again.')
      const r = await c.execute({ sql: 'SELECT * FROM customers WHERE email=?', args: [em] })
      const row = r.rows[0]
      if (!row || !checkPassword(String(body.password || ''), row.password_hash)) { noteFail(tk); noteFail(ipk); await noteFailDb(c, 'lf:' + tk); fail(401, 'Wrong email or password.') }
      if (row.status !== 'active') fail(403, 'This account is inactive. Please contact support.')
      clearFails(tk); await clearFailsDb(c, 'lf:' + tk)
      return send(res, 200, { token: customerToken(row.id, row.password_hash), customer: { ...mapCustomer(row), photo: row.photo || '' } })
    }
    if (key === 'customer/addresses' || /^customer\/addresses\/\d+$/.test(key)) {
      const me = await requireCustomer(req)
      const aid = seg[2] ? Number(seg[2]) : null
      if (m === 'GET' && !aid) {
        const r = await c.execute({ sql: 'SELECT * FROM addresses WHERE customer_id=? ORDER BY is_default DESC, id DESC', args: [me.id] })
        return send(res, 200, { addresses: r.rows.map(mapAddress) })
      }
      if (m === 'POST' && !aid) {
        const v = validateAddress(body); if (!v.ok) fail(422, Object.values(v.errors)[0], v.errors)
        const id = await rememberAddress(c, me.id, null, v.address)
        const r = await c.execute({ sql: 'SELECT * FROM addresses WHERE id=?', args: [id] })
        return send(res, 201, { address: mapAddress(r.rows[0]) })
      }
      if (aid && (m === 'PATCH' || m === 'PUT')) {
        const own = await c.execute({ sql: 'SELECT * FROM addresses WHERE id=? AND customer_id=?', args: [aid, me.id] })
        if (!own.rows[0]) fail(404, 'Address not found.')
        const v = validateAddress({ ...mapAddress(own.rows[0]), ...body }); if (!v.ok) fail(422, Object.values(v.errors)[0], v.errors)
        const a = v.address
        await c.execute({ sql: 'UPDATE addresses SET name=?,phone=?,address=?,city=?,pincode=?,updated=? WHERE id=?', args: [a.name, a.phone, a.address, a.city, a.pincode, new Date().toISOString(), aid] })
        if (body.isDefault === true) { await c.execute({ sql: 'UPDATE addresses SET is_default=0 WHERE customer_id=?', args: [me.id] }); await c.execute({ sql: 'UPDATE addresses SET is_default=1 WHERE id=?', args: [aid] }) }
        const r = await c.execute({ sql: 'SELECT * FROM addresses WHERE id=?', args: [aid] })
        return send(res, 200, { address: mapAddress(r.rows[0]) })
      }
      if (aid && m === 'DELETE') {
        await c.execute({ sql: 'DELETE FROM addresses WHERE id=? AND customer_id=?', args: [aid, me.id] })
        return send(res, 200, { ok: true })
      }
      fail(405, 'Method not allowed.')
    }
    if (m === 'PATCH' && key === 'customer/me') {
      const me = await requireCustomer(req)
      const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
      const fields = {}
      const nameErr = rules.name(b.name); if (nameErr) fields.name = nameErr
      const phoneErr = rules.phone(b.phone); if (phoneErr) fields.phone = phoneErr
      if (Object.keys(fields).length) fail(422, 'Please fix the highlighted fields.', fields)
      const name = String(b.name).replace(/\s+/g, ' ').trim(), phone = cleanPhone(b.phone)
      await c.execute({ sql: 'UPDATE customers SET name=?, phone=? WHERE id=?', args: [name, phone, me.id] })
      const r = await c.execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [me.id] })
      return send(res, 200, { customer: { ...mapCustomer(r.rows[0]), photo: r.rows[0].photo || '' } })
    }
    if (m === 'PUT' && key === 'customer/photo') {
      const me = await requireCustomer(req)
      const photo = String(body?.photo || '')
      if (photo && (!/^data:image\/(png|jpe?g|webp|gif|avif);base64,/.test(photo) || !okImage(photo) || photo.length > 150000)) fail(400, 'Please choose a smaller PNG, JPG or WebP photo.')
      await c.execute({ sql: 'UPDATE customers SET photo=? WHERE id=?', args: [photo, me.id] })
      return send(res, 200, { photo })
    }
    if (m === 'GET' && key === 'customer/me') return send(res, 200, { customer: await requireCustomer(req) })
    if (m === 'GET' && key === 'customer/orders') {
      const me = await requireCustomer(req)
      const r = await c.execute({ sql: "SELECT * FROM orders WHERE COALESCE(pay_status,'')<>'failed' AND (json_extract(customer,'$.customerId')=? OR lower(json_extract(customer,'$.email'))=?) ORDER BY date DESC LIMIT 100", args: [me.id, me.email] })
      const ids = r.rows.map((x) => x.id)
      const done = ids.length ? await c.execute({ sql: `SELECT order_id, product_id FROM reviews WHERE order_id IN (${ids.map(() => '?').join(',')})`, args: ids }) : { rows: [] }
      const rv = {}; done.rows.forEach((d) => { (rv[d.order_id] ||= []).push(Number(d.product_id)) })
      return send(res, 200, { orders: (await publicOrders(c, r.rows)).map((o) => ({ ...publicOrder(o), customer: o.customer, reviewed: rv[o.id] || [] })) })
    }
    if (m === 'POST' && key === 'customer/reviews') {
      const me = await requireCustomer(req)
      const orderId = String(body.orderId || ''), productId = Number(body.productId)
      const text = String(body.text || '').trim().slice(0, 1000)
      if (!orderId || !productId || !text) fail(400, 'Please write a few words about the product.')
      const o = await c.execute({ sql: 'SELECT * FROM orders WHERE id=?', args: [orderId] })
      const ord = o.rows[0] && mapOrder(o.rows[0])
      if (!ord || !(ord.customer?.customerId === me.id || String(ord.customer?.email || '').toLowerCase() === me.email.toLowerCase())) fail(404, 'Order not found.')
      if (ord.status !== 'Delivered') fail(400, 'You can review a product once the order is delivered.')
      if (!ord.items.some((i) => Number(i.id) === productId)) fail(400, 'That product is not in this order.')
      const dup = await c.execute({ sql: 'SELECT 1 FROM reviews WHERE order_id=? AND product_id=?', args: [orderId, productId] })
      if (dup.rows.length) fail(409, 'You have already reviewed this product.')
      await c.execute({ sql: 'INSERT INTO reviews (id,product_id,name,rating,text,date,status,order_id) VALUES (?,?,?,?,?,?,?,?)', args: [nextId(), productId, me.name.slice(0, 60), Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5))), text, new Date().toISOString(), 'pending', orderId] })
      return send(res, 201, { ok: true })
    }

    // ---------- admin auth
    if (m === 'GET' && key === 'admin/status') {
      const cnt = await c.execute('SELECT COUNT(*) n FROM admins')
      return send(res, 200, { hasAdmin: Number(cnt.rows[0]?.n) > 0 })
    }
    if (m === 'POST' && key === 'admin/setup') {
      const cnt = await c.execute('SELECT COUNT(*) n FROM admins')
      if (Number(cnt.rows[0]?.n) > 0) fail(403, 'An admin account already exists. Please log in.')
      // on the live site the very first admin can only be created by someone who knows ADMIN_SETUP_TOKEN (otherwise use `npm run create-admin`)
      if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
        const need = process.env.ADMIN_SETUP_TOKEN || ''
        const got = String(body.setupToken || '')
        if (!need || need.length !== got.length || !crypto.timingSafeEqual(Buffer.from(need), Buffer.from(got))) fail(403, 'Admin setup is locked. Use the create-admin script.')
      }
      const name = String(body.name || 'Super Admin').trim().slice(0, 80) || 'Super Admin'
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      if (!EMAIL_RE.test(email)) fail(400, 'Please enter a valid email address.')
      { const w = weakPassword(password); if (w) fail(400, w) }
      const id = Date.now()
      await c.execute({
        sql: "INSERT INTO admins (id,name,email,phone,password_hash,role,perms,status,created) VALUES (?,?,?,'',?,'super',?,'active',?)",
        args: [id, name, email, hashPassword(password), JSON.stringify(PERMS), new Date().toISOString()],
      })
      const row = (await c.execute({ sql: 'SELECT * FROM admins WHERE id=?', args: [id] })).rows[0]
      return send(res, 201, { token: adminToken(row.id, row.password_hash), admin: mapAdmin(row) })
    }
    if (m === 'POST' && key === 'admin/login') {
      const em = String(body.email || '').trim().toLowerCase()
      const tk = 'a:' + em, ipk = 'ai:' + ip(req)
      if (throttled(tk) || throttled(ipk) || await lockedDb(c, 'lf:' + tk)) fail(429, 'Too many attempts. Please wait a few minutes and try again.')
      const r = await c.execute({ sql: 'SELECT * FROM admins WHERE email=?', args: [em] })
      const row = r.rows[0]
      if (!row || !checkPassword(String(body.password || ''), row.password_hash)) { noteFail(tk); noteFail(ipk); await noteFailDb(c, 'lf:' + tk); fail(401, 'Wrong email or password.') }
      if (row.status !== 'active') fail(403, 'This account is disabled. Ask the super admin.')
      clearFails(tk); await clearFailsDb(c, 'lf:' + tk)
      return send(res, 200, { token: adminToken(row.id, row.password_hash), admin: mapAdmin(row) })
    }

    // ---------- admin (token required)
    if (seg[0] === 'admin') {
      const me = await requireAdmin(req)
      if (m !== 'GET') memClear() // public catalog cache is only cleared by authenticated changes
      const can = (p) => isTop(me) || me.perms.includes(p)
      const need = async (p) => { if (!can(p)) fail(403, 'You do not have permission for this.') }

      if (m === 'GET' && key === 'admin/data') {
        const [prods, cats, ords, revs, adms, settings, custs, posts] = await Promise.all([c.execute(`SELECT ${PRODUCT_COLS} FROM products ORDER BY id`), c.execute(`SELECT ${CATEGORY_COLS} FROM categories ORDER BY position`), c.execute('SELECT * FROM orders ORDER BY date DESC'), c.execute('SELECT * FROM reviews ORDER BY date DESC'), isTop(me) ? c.execute(me.role === 'developer' ? 'SELECT * FROM admins ORDER BY id' : "SELECT * FROM admins WHERE role!='developer' ORDER BY id") : { rows: [] }, getSettings(), can('orders') ? c.execute('SELECT * FROM customers ORDER BY id DESC') : { rows: [] }, can('blog') ? c.execute('SELECT * FROM posts ORDER BY date DESC, id DESC') : { rows: [] }])
        return send(res, 200, { me, customers: custs.rows.map(mapCustomer), products: prods.rows.map(mapProduct).map(slimProduct), categories: cats.rows.map(mapCategory).map(slimCategory), orders: can('orders') ? await publicOrders(c, ords.rows) : [], reviews: can('reviews') ? revs.rows.map(mapReview) : [], admins: adms.rows.map(mapAdmin), posts: posts.rows.map(mapPost).map(slimPost), settings })
      }
      if (m === 'PUT' && seg[1] === 'products' && seg[2]) {
        await need('products')
        const price = Number(body.price)
        const stock = body.stock === undefined ? 0 : Number(body.stock)
        const mrp = body.mrp === undefined || body.mrp === '' ? price : Number(body.mrp)
        const name = String(body.name || '').trim()
        const pid = Number(seg[2])
        if (!Number.isSafeInteger(pid) || pid <= 0) fail(400, 'Invalid product id.')
        if (!name || name.length > 140) fail(400, 'Product name is required (up to 140 characters).')
        if (!Number.isFinite(price) || price <= 0 || price > 1e7) fail(400, 'Enter a valid price above 0.')
        if (!Number.isFinite(stock) || stock < 0 || stock > 1e6) fail(400, 'Stock must be between 0 and 1,000,000.')
        if (!Number.isFinite(mrp) || mrp < 0 || mrp > 1e7) fail(400, 'MRP must be 0 or greater.')
        if (String(body.description || '').length > 5000) fail(400, 'Description is too long (5,000 characters max).')
        if (body.status !== undefined && !['active', 'draft'].includes(body.status)) fail(400, 'Invalid product status.')
        if (Array.isArray(body.images) && body.images.length > 12) fail(400, 'A product can have up to 12 photos.')
        if (Array.isArray(body.options) && body.options.length > 6) fail(400, 'A product can have up to 6 option groups (like Size, Material).')
        if (Array.isArray(body.colors) && body.colors.length > 30) fail(400, 'A product can have up to 30 colours.')
        body.video = String(body.video || '').trim()
        body.restock = String(body.restock || '').trim()
        if (body.restock && (!/^\d{4}-\d{2}-\d{2}$/.test(body.restock) || isNaN(Date.parse(body.restock)))) fail(400, 'Restock date must be a real date.')
        if (body.video && (!/^https:\/\//i.test(body.video) || body.video.length > 500 || !parseVideo(body.video))) fail(400, 'Video link: use a https YouTube, Vimeo or Instagram link, or a direct .mp4 / .webm file link.')
        const catSlug = String(body.category || '').trim()
        if (!catSlug) fail(400, 'Choose a category.')
        if (!(await c.execute({ sql: 'SELECT 1 FROM categories WHERE slug=?', args: [catSlug] })).rows.length) fail(400, 'That category does not exist.')
        let handle = String(body.handle || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || `product-${pid}`
        // a handle is unique; INSERT OR REPLACE would otherwise silently delete the other product that owns it
        if ((await c.execute({ sql: 'SELECT 1 FROM products WHERE handle=? AND id<>?', args: [handle, pid] })).rows.length) handle = `${handle}-${pid}`
        body.handle = handle
        body = await restoreProductMedia(c, Number(seg[2]), body)
        if (!okImage(body.image) || (Array.isArray(body.images) ? body.images : []).some((v) => !okImage(v))) fail(400, 'Only PNG, JPG, WebP, GIF or AVIF photos can be used.')
        // with Cloudflare R2 switched on, new photos are stored there and only their short public URLs go in the database
        body.image = await offload(body.image, `products/${Number(seg[2])}`)
        if (Array.isArray(body.images)) body.images = await offload(body.images, `products/${Number(seg[2])}`)
        const p = { ...body, id: Number(seg[2]), name, category: catSlug, price, mrp: mrp < price ? price : mrp, stock: Math.floor(stock) }
        await c.execute(insProduct(p)); return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'products' && seg[2]) { await need('products'); await c.execute({ sql: 'DELETE FROM products WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'POST' && key === 'admin/video-upload') {
        await need('products')
        const type = String(body.type || ''), size = Number(body.size) || 0
        if (size > 40 * 1024 * 1024) fail(400, 'Video is too large (40 MB max). Trim or compress it first.')
        const u = presignVideoPut(type)
        if (!u) fail(400, r2Enabled() ? 'Use an MP4, WebM or MOV video.' : 'Video upload needs Cloudflare R2 to be set up.')
        return send(res, 200, u)
      }
      if (m === 'GET' && key === 'admin/media-check') {
        await need('products')
        const r = await c.execute("SELECT id, name, CASE WHEN image IS NULL OR image='' THEN 1 ELSE 0 END AS empty, substr(image,1,60) AS head, length(image) AS len FROM products ORDER BY id")
        const issues = []
        for (const x of r.rows) {
          if (Number(x.empty)) issues.push({ id: Number(x.id), name: x.name, problem: 'No photo' })
          else if (/^data:/.test(x.head) && !/^data:image\/(png|jpe?g|webp|gif|avif);base64,/.test(x.head)) issues.push({ id: Number(x.id), name: x.name, problem: 'Photo is not a supported image type' })
          else if (/^(javascript|vbscript):/i.test(x.head)) issues.push({ id: Number(x.id), name: x.name, problem: 'Photo link is not allowed' })
        }
        return send(res, 200, { checked: r.rows.length, issues })
      }
      if (m === 'GET' && key === 'admin/customers') {
        await need('orders')
        const [cu, ad] = await Promise.all([c.execute('SELECT id,name,email,phone,status,created FROM customers ORDER BY id DESC'), c.execute('SELECT customer_id,name,phone,address,city,pincode,is_default FROM addresses ORDER BY is_default DESC, id DESC')])
        const by = new Map()
        for (const r of ad.rows) { const k = Number(r.customer_id); if (!by.has(k)) by.set(k, []); by.get(k).push(mapAddress(r)) }
        return send(res, 200, { customers: cu.rows.map((r) => ({ ...mapCustomer(r), addresses: by.get(Number(r.id)) || [] })) })
      }
      if (m === 'PUT' && seg[1] === 'customers' && seg[2] && seg[3] === 'status') {
        await need('orders')
        const id = Number(seg[2]); const st = body.status
        if (!Number.isFinite(id) || !['active', 'inactive'].includes(st)) fail(400, 'Status must be active or inactive.')
        const r = await c.execute({ sql: 'UPDATE customers SET status=? WHERE id=?', args: [st, id] })
        if (!r.rowsAffected) fail(404, 'Customer not found.')
        return send(res, 200, { ok: true, status: st })
      }
      if (m === 'PUT' && key === 'admin/payments/online') {
        await need('settings')
        const on = body.on === true
        await c.execute({ sql: "INSERT OR REPLACE INTO settings (key,value) VALUES ('online_pay',?)", args: [on ? 'on' : 'off'] })
        return send(res, 200, { ok: true, switchOn: on })
      }
      if (m === 'GET' && key === 'admin/transactions') {
        await need('orders')
        // everything the page needs is fetched at the same time
        const [, r, rf, sw] = await Promise.all([
          expireStalePending(c).catch(() => {}),
          c.execute("SELECT t.*, json_extract(o.customer,'$.name') AS cname, json_extract(o.customer,'$.email') AS cemail FROM transactions t LEFT JOIN orders o ON o.id=t.order_id ORDER BY t.created DESC LIMIT 1000"),
          c.execute('SELECT id, tx_id, amount, status, reason, created FROM refunds ORDER BY created DESC LIMIT 3000'),
          onlineSwitch(c),
        ])
        const byTx = {}; rf.rows.forEach((x) => { (byTx[x.tx_id] ||= []).push({ id: x.id, amount: Number(x.amount), status: x.status, reason: x.reason, created: x.created }) })
        return send(res, 200, { enabled: rzpEnabled(), switchOn: sw, canToggle: can('settings'), canRefund: can('refunds'), transactions: r.rows.map((x) => ({ id: x.id, orderId: x.order_id, paymentId: x.rzp_payment_id || '', refunded: Number(x.refunded || 0), refunds: byTx[x.id] || [], amount: Number(x.amount), currency: x.currency, status: x.status, method: x.method || '', error: x.error || '', created: x.created, paidAt: x.paid_at || '', customer: x.cname || '', email: x.cemail || '' })) })
      }
      if (m === 'POST' && seg[1] === 'transactions' && seg[2] && seg[3] === 'refund') {
        await need('refunds')
        const tx = (await c.execute({ sql: 'SELECT * FROM transactions WHERE id=?', args: [decodeURIComponent(seg[2])] })).rows[0]
        if (!tx || tx.status !== 'paid' && tx.status !== 'refunded' || !tx.rzp_payment_id) fail(404, 'Only a successful payment can be refunded.')
        return send(res, 200, await refundPayment(c, me, tx, body.amount, body.reason))
      }
      // cancelling an order that was paid online = refunding it: the order only becomes Cancelled once the refund has gone through
      if (m === 'POST' && seg[1] === 'orders' && seg[2] && seg[3] === 'cancel-refund') {
        await need('orders'); await need('refunds')
        const ord = (await c.execute({ sql: 'SELECT status, pay_status, payment FROM orders WHERE id=?', args: [seg[2]] })).rows[0]
        if (!ord) fail(404, 'Order not found.')
        if (ord.status !== 'Processing') fail(409, `An order that is ${ord.status.toLowerCase()} can't be cancelled. Only Processing orders can.`)
        const tx = (await c.execute({ sql: "SELECT * FROM transactions WHERE order_id=? AND status='paid' AND rzp_payment_id<>'' AND amount - COALESCE(refunded,0) > 0.001 ORDER BY created DESC LIMIT 1", args: [seg[2]] })).rows[0]
        if (!tx) fail(409, 'There is no online payment left to refund for this order.')
        return send(res, 200, await refundPayment(c, me, tx, undefined, 'Order cancelled'))
      }
      if (m === 'GET' && key === 'admin/free-gifts') {
        await need('products')
        const r = await c.execute('SELECT * FROM free_gifts ORDER BY id DESC')
        return send(res, 200, { gifts: r.rows.map((g) => ({ id: Number(g.id), name: String(g.name), image: String(g.image || ''), active: !!g.active })) })
      }
      if ((m === 'POST' && key === 'admin/free-gifts') || (m === 'PUT' && seg[1] === 'free-gifts' && seg[2])) {
        await need('products')
        const name = String(body?.name || '').trim().slice(0, 80)
        const image = String(body?.image || '')
        if (!name) fail(400, 'Please enter the gift name.')
        if (image && !/^(data:image\/|https?:\/\/|\/)/.test(image)) fail(400, 'That image is not valid.')
        if (image.length > 400000) fail(400, 'That image is too large. Use a smaller one.')
        const active = body?.active === false ? 0 : 1
        if (m === 'POST') await c.execute({ sql: 'INSERT INTO free_gifts (name,image,active,created) VALUES (?,?,?,?)', args: [name, image, active, new Date().toISOString()] })
        else await c.execute({ sql: 'UPDATE free_gifts SET name=?, image=?, active=? WHERE id=?', args: [name, image, active, Number(seg[2])] })
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'free-gifts' && seg[2]) { await need('products'); await c.execute({ sql: 'DELETE FROM free_gifts WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'GET' && key === 'admin/coupons') {
        await need('coupons')
        const r = await c.execute('SELECT * FROM coupons ORDER BY created DESC, code')
        return send(res, 200, { coupons: r.rows.map(mapCoupon) })
      }
      if (m === 'PUT' && seg[1] === 'coupons' && seg[2]) {
        await need('coupons')
        const r = cleanCouponBody({ ...body, code: decodeURIComponent(seg[2]) })
        if (r.error) fail(400, r.error)
        const x = r.coupon
        await c.execute({ sql: `INSERT INTO coupons (code,type,value,min_order,max_discount,usage_limit,expires,active,created) VALUES (?,?,?,?,?,?,?,?,?)
          ON CONFLICT(code) DO UPDATE SET type=excluded.type,value=excluded.value,min_order=excluded.min_order,max_discount=excluded.max_discount,usage_limit=excluded.usage_limit,expires=excluded.expires,active=excluded.active`, args: [x.code, x.type, x.value, x.minOrder, x.maxDiscount, x.usageLimit, x.expires, x.active ? 1 : 0, new Date().toISOString()] })
        const row = (await c.execute({ sql: 'SELECT * FROM coupons WHERE code=?', args: [x.code] })).rows[0]
        return send(res, 200, { coupon: mapCoupon(row) })
      }
      if (m === 'DELETE' && seg[1] === 'coupons' && seg[2]) { await need('coupons'); await c.execute({ sql: 'DELETE FROM coupons WHERE code=?', args: [decodeURIComponent(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'GET' && key === 'admin/subscribers') {
        await need('subscribers')
        const r = await c.execute('SELECT email, date, source FROM subscribers ORDER BY date DESC')
        return send(res, 200, { subscribers: r.rows.map((x) => ({ email: x.email, date: x.date, source: x.source || 'footer' })) })
      }
      if (m === 'DELETE' && seg[1] === 'subscribers' && seg[2]) {
        await need('subscribers')
        await c.execute({ sql: 'DELETE FROM subscribers WHERE email=?', args: [decodeURIComponent(seg.slice(2).join('/'))] })
        return send(res, 200, { ok: true })
      }
      if (m === 'PUT' && seg[1] === 'posts' && seg[2]) {
        await need('blog')
        const id = Number(seg[2])
        const title = String(body.title || '').trim().slice(0, 160)
        if (!title) fail(400, 'Post title is required.')
        let image = String(body.image || '')
        if (image.startsWith('/api/media/b/')) { const o = await c.execute({ sql: 'SELECT image FROM posts WHERE id=?', args: [id] }); image = o.rows[0]?.image || '' }
        if (!okImage(image)) fail(400, 'Only PNG, JPG, WebP, GIF or AVIF photos can be used.')
        let slug = slugify(body.slug || title) || 'post-' + id
        const dup = await c.execute({ sql: 'SELECT id FROM posts WHERE slug=? AND id<>?', args: [slug, id] })
        if (dup.rows.length) slug = `${slug}-${id}`
        const date = /^\d{4}-\d{2}-\d{2}/.test(body.date || '') ? String(body.date).slice(0, 10) : new Date().toISOString().slice(0, 10)
        await c.execute(insPost({ id, slug, title, excerpt: String(body.excerpt || '').slice(0, 300), body: String(body.body || '').slice(0, 30000), emoji: String(body.emoji || '').slice(0, 8), image, status: body.status, date }))
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'posts' && seg[2]) { await need('blog'); await c.execute({ sql: 'DELETE FROM posts WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'PUT' && seg[1] === 'categories' && seg[2]) {
        await need('categories')
        const name = String(body.name || '').trim()
        if (!name || name.length > 60) fail(400, 'Category name is required (up to 60 characters).')
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(seg[2]) || seg[2].length > 80) fail(400, 'Invalid category address.')
        if (body.color && !/^#[0-9a-fA-F]{3,8}$/.test(String(body.color))) fail(400, 'Choose a valid colour.')
        if (body.status !== undefined && !['active', 'inactive'].includes(body.status)) fail(400, 'Invalid category status.')
        if (Array.isArray(body.subs) && (body.subs.length > 40 || body.subs.some((x) => typeof x !== 'string' || x.length > 60))) fail(400, 'Sub-categories are limited to 40 short names.')
        const old = await c.execute({ sql: 'SELECT position FROM categories WHERE slug=?', args: [seg[2]] })
        const cnt = await c.execute('SELECT COUNT(*) n FROM categories')
        body = await restoreCategoryImage(c, seg[2], body)
        if (!okImage(body.image)) fail(400, 'Only PNG, JPG, WebP, GIF or AVIF photos can be used.')
        body.image = await offload(body.image, `categories/${seg[2]}`)
        await c.execute(insCategory({ ...body, name, slug: seg[2], position: old.rows[0] ? Number(old.rows[0].position) : Number(cnt.rows[0].n) })); return send(res, 200, { ok: true })
      }
      if (m === 'POST' && seg[1] === 'categories' && seg[2] && seg[3] === 'rename') {
        await need('categories')
        const to = String(body.slug || '').trim()
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(to) || to.length > 80) fail(400, 'Category address can only use lowercase letters, numbers and dashes.')
        if (to === seg[2]) return send(res, 200, { ok: true })
        if (!(await c.execute({ sql: 'SELECT 1 FROM categories WHERE slug=?', args: [seg[2]] })).rows.length) fail(404, 'Category not found.')
        if ((await c.execute({ sql: 'SELECT 1 FROM categories WHERE slug=?', args: [to] })).rows.length) fail(400, 'Another category already uses that address.')
        await c.batch([{ sql: 'UPDATE categories SET slug=? WHERE slug=?', args: [to, seg[2]] }, { sql: 'UPDATE products SET category=? WHERE category=?', args: [to, seg[2]] }], 'write')
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'categories' && seg[2]) {
        await need('categories')
        const used = await c.execute({ sql: 'SELECT COUNT(*) n FROM products WHERE category=?', args: [seg[2]] })
        const n = Number(used.rows[0]?.n || 0)
        if (n > 0) fail(409, `Move or delete the ${n} product${n === 1 ? '' : 's'} in this category first.`)
        await c.execute({ sql: 'DELETE FROM categories WHERE slug=?', args: [seg[2]] }); return send(res, 200, { ok: true })
      }
      if (m === 'PATCH' && seg[1] === 'orders' && seg[2]) {
        await need('orders')
        const sets = [], args = []
        if (body.status !== undefined) {
          const st = String(body.status)
          if (!ORDER_STATUSES.includes(st)) fail(400, 'Invalid order status.')
          const cur = (await c.execute({ sql: 'SELECT status, pay_status, payment, items, coupon FROM orders WHERE id=?', args: [seg[2]] })).rows[0]
          if (!cur) fail(404, 'Order not found.')
          if (st === 'Cancelled' && cur.status !== 'Cancelled' && cur.payment === 'online' && cur.pay_status === 'paid') fail(409, 'This order was paid online. Cancel it by refunding the payment: it becomes cancelled once the refund succeeds.')
          if (st === 'Cancelled' && cur.status !== 'Cancelled' && cur.status !== 'Processing') fail(409, `Only an order that is still Processing can be cancelled (this one is ${cur.status.toLowerCase()}).`)
          const from = ORDER_STATUSES.indexOf(cur.status), to = ORDER_STATUSES.indexOf(st)
          const cancelled = cur.status === 'Cancelled'
          if (st !== cur.status && (cancelled || (cur.status === 'Delivered' && st !== 'Delivered') || (st !== 'Cancelled' && to < from))) fail(409, `An order that is ${cur.status.toLowerCase()} can't be changed to ${st.toLowerCase()}.`)
          if (st === 'Cancelled' && cur.status !== 'Cancelled') {
            // guarded so a double click can't give the stock back twice; stock + coupon use return unless the parcel already left
            const g = await c.execute({ sql: "UPDATE orders SET status='Cancelled' WHERE id=? AND status=?", args: [seg[2], cur.status] })
            if (g.rowsAffected && ['Pending', 'Processing', 'Packed'].includes(cur.status)) {
              const per = {}; JSON.parse(cur.items || '[]').forEach((i) => { per[i.id] = (per[i.id] || 0) + Number(i.qty) })
              await c.batch([
                ...Object.entries(per).map(([pid, qty]) => ({ sql: 'UPDATE products SET stock = stock + ? WHERE id=?', args: [qty, Number(pid)] })),
                ...(cur.coupon ? [{ sql: 'UPDATE coupons SET used = MAX(0, used - 1) WHERE code=?', args: [cur.coupon] }] : []),
              ], 'write')
              if (_mem.cat) _mem.cat.t = Math.min(_mem.cat.t, Date.now() - 10000)
            }
          } else { sets.push('status=?'); args.push(st) }
        }
        if (body.tracking && typeof body.tracking === 'object') {
          const cleanTrack = {
            courier: String(body.tracking.courier || '').trim().slice(0, 80),
            number: String(body.tracking.number || '').trim().slice(0, 80),
            note: String(body.tracking.note || '').trim().slice(0, 400),
          }
          sets.push('tracking=?'); args.push(JSON.stringify(cleanTrack))
        }
        if (sets.length) await c.execute({ sql: `UPDATE orders SET ${sets.join(',')} WHERE id=?`, args: [...args, seg[2]] })
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'orders' && seg[2]) { await need('orders'); await c.execute({ sql: 'DELETE FROM orders WHERE id=?', args: [seg[2]] }); return send(res, 200, { ok: true }) }
      if (m === 'POST' && key === 'admin/orders/import') {
        await need('orders')
        if (!Array.isArray(body.orders) || body.orders.length > 1000) fail(400, 'Import up to 1,000 orders at a time.')
        await c.batch((body.orders || []).map((o) => ({ sql: 'INSERT OR REPLACE INTO orders (id,date,status,payment,total,discount,customer,items,tracking) VALUES (?,?,?,?,?,?,?,?,?)', args: [o.id, o.date, ORDER_STATUSES.includes(o.status) ? o.status : 'Processing', o.payment, o.total, o.discount || 0, JSON.stringify(o.customer || {}), JSON.stringify(o.items || []), JSON.stringify(o.tracking || {})] })), 'write')
        return send(res, 200, { ok: true })
      }
      if (m === 'PUT' && seg[1] === 'reviews' && seg[2]) {
        await need('reviews')
        const id = Number(seg[2])
        const existing = await c.execute({ sql: 'SELECT * FROM reviews WHERE id=?', args: [id] })
        const prev = existing.rows[0] ? mapReview(existing.rows[0]) : {}
        const status = body.status ?? prev.status ?? 'pending'
        if (!REVIEW_STATUSES.includes(status)) fail(400, 'Invalid review status.')
        const ratingRaw = Number(body.rating ?? prev.rating ?? 5)
        const rating = Number.isFinite(ratingRaw) ? Math.min(5, Math.max(1, Math.round(ratingRaw))) : 5
        const merged = {
          id,
          productId: body.productId ?? prev.productId,
          name: String(body.name ?? prev.name ?? '').trim().slice(0, 80),
          rating,
          text: String(body.text ?? prev.text ?? '').trim().slice(0, 1000),
          date: body.date ?? prev.date ?? new Date().toISOString(),
          status,
        }
        if (!merged.productId || !merged.name || !merged.text) {
          fail(400, 'Product, customer name, and review text are required.')
        }
        if (!(await c.execute({ sql: 'SELECT 1 FROM products WHERE id=?', args: [Number(merged.productId)] })).rows.length) fail(400, 'That product does not exist.')
        await c.execute(insReview(merged))
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'reviews' && seg[2]) { await need('reviews'); await c.execute({ sql: 'DELETE FROM reviews WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      // Admin > Seasons: saves ONLY the season switches and dates (a few bytes), not the whole settings row with its megabytes of banner photos
      if (m === 'PUT' && key === 'admin/seasons') {
        await need('settings')
        const names = SEASONS.map(([k]) => k)
        const seasons = {}, seasonDates = {}
        const inSeasons = body.seasons && typeof body.seasons === 'object' ? body.seasons : {}
        for (const k of names) if (['auto', 'on', 'off'].includes(inSeasons[k])) seasons[k] = inSeasons[k]
        if (Object.values(seasons).filter((v) => v === 'on').length > 1) fail(400, 'Only one season can be switched on at a time.')
        const inDates = body.seasonDates && typeof body.seasonDates === 'object' ? body.seasonDates : {}
        const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
        for (const k of names) { const d = inDates[k]; if (d && MD.test(String(d.from)) && MD.test(String(d.to))) seasonDates[k] = { from: String(d.from), to: String(d.to) } }
        const up = await c.execute({ sql: "UPDATE settings SET value=json_set(value,'$.seasons',json(?),'$.seasonDates',json(?)) WHERE key='site'", args: [JSON.stringify(seasons), JSON.stringify(seasonDates)] })
        if (!up.rowsAffected) await c.execute({ sql: "INSERT OR REPLACE INTO settings (key,value) VALUES ('site',?)", args: [JSON.stringify({ ...defaultSettings, seasons, seasonDates })] })
        return send(res, 200, { ok: true })
      }
      if (m === 'PUT' && key === 'admin/settings') {
        await need('settings')
        const nextSettings = { ...defaultSettings, ...body }
        for (const k of ['instagram', 'pinterest', 'youtube', 'facebook']) if (!okLink(nextSettings[k])) fail(400, `The ${k} link must start with https://`)
        for (const list of [nextSettings.banners, nextSettings.promos]) for (const b of Array.isArray(list) ? list : []) {
          if (!okLink(b?.ctaLink)) fail(400, 'Banner button links must start with https:// or / (for a page on this site).')
          if (!okImage(b?.image)) fail(400, 'Banner images must be PNG, JPG, WebP, GIF or AVIF photos.')
        }
        const freeShip = Number(nextSettings.freeShip)
        const shipFee = Number(nextSettings.shipFee)
        if (!Number.isFinite(freeShip) || freeShip < 0) fail(400, 'Free shipping threshold must be 0 or greater.')
        if (!Number.isFinite(shipFee) || shipFee < 0) fail(400, 'Shipping fee must be 0 or greater.')
        { const d = String(nextSettings.deliveryDays ?? '').trim(); if (d && !/^\d{1,2}(\s*[-–]\s*\d{1,2})?$/.test(d)) fail(400, 'Delivery days must be a number like 5, or a range like 3-5.'); nextSettings.deliveryDays = d }
        nextSettings.freeShip = freeShip
        nextSettings.shipFee = shipFee
        await c.execute({ sql: "INSERT OR REPLACE INTO settings (key,value) VALUES ('site',?)", args: [JSON.stringify(nextSettings)] })
        return send(res, 200, { ok: true })
      }

      if (m === 'PATCH' && key === 'admin/profile') {
        const name = String(body.name || '').trim().slice(0, 80)
        if (!name) fail(400, 'Name is required.')
        // the sign-in email is locked: only name and phone can be changed from the profile page
        await c.execute({ sql: 'UPDATE admins SET name=?, phone=? WHERE id=?', args: [name, String(body.phone || '').trim().slice(0, 30), me.id] })
        return send(res, 200, { ok: true })
      }
      if (m === 'PUT' && key === 'admin/photo') {
        const photo = String(body?.photo || '')
        if (photo && (!/^data:image\/(png|jpe?g|webp|gif|avif);base64,/.test(photo) || !okImage(photo) || photo.length > 150000)) fail(400, 'Please choose a smaller PNG, JPG or WebP photo.')
        await c.execute({ sql: 'UPDATE admins SET photo=? WHERE id=?', args: [photo, me.id] })
        return send(res, 200, { photo })
      }
      if (m === 'POST' && key === 'admin/password') {
        const r = await c.execute({ sql: 'SELECT password_hash FROM admins WHERE id=?', args: [me.id] })
        if (throttled('p:' + me.id)) fail(429, 'Too many attempts. Please wait a few minutes and try again.')
        if (!checkPassword(String(body.current || ''), r.rows[0].password_hash)) { noteFail('p:' + me.id); fail(400, 'Current password is wrong.') }
        { const w = weakPassword(body.next); if (w) fail(400, w) }
        const nh = hashPassword(String(body.next))
        await c.execute({ sql: 'UPDATE admins SET password_hash=? WHERE id=?', args: [nh, me.id] }); return send(res, 200, { ok: true, token: adminToken(me.id, nh) }) // old sessions stop working; this one gets a fresh token
      }

      // admins management (super only)
      if (seg[1] === 'admins') {
        await requireAdmin(req, 'super')
        if (m === 'POST' && !seg[2]) {
          const name = String(body.name || '').trim().slice(0, 80)
          const email = String(body.email || '').trim().toLowerCase()
          const password = String(body.password || '')
          if (!name || !email) fail(400, 'Name and email are required.')
          { const w = weakPassword(password); if (w) fail(400, w) }
          if (!EMAIL_RE.test(email)) fail(400, 'Please enter a valid email address.')
          try { await c.execute({ sql: "INSERT INTO admins (id,name,email,phone,password_hash,role,perms,status,created) VALUES (?,?,?,?,?,'sub',?,?,?)", args: [nextId(), name, email, String(body.phone || '').trim().slice(0, 30), hashPassword(password), JSON.stringify((body.perms || []).filter((p) => PERMS.includes(p))), body.status === 'disabled' ? 'disabled' : 'active', new Date().toISOString()] }) } catch { fail(409, 'That email is already an admin.') }
          return send(res, 201, { ok: true })
        }
        if (m === 'PATCH' && seg[2]) {
          const id = Number(seg[2]); const t = await c.execute({ sql: 'SELECT role FROM admins WHERE id=?', args: [id] })
          if (!t.rows[0]) fail(404, 'Admin not found.'); if (t.rows[0].role === 'super' || t.rows[0].role === 'developer') fail(400, 'The super admin cannot be changed here.')
          if (body.email !== undefined && !EMAIL_RE.test(String(body.email).trim().toLowerCase())) fail(400, 'Please enter a valid email address.')
          if (body.password) { const w = weakPassword(body.password); if (w) fail(400, w) }
          const sets = [], args = []
          for (const [k, col, f] of [['name', 'name', (v) => String(v).trim().slice(0, 80)], ['email', 'email', (v) => String(v).trim().toLowerCase()], ['phone', 'phone', (v) => String(v).trim().slice(0, 30)], ['status', 'status', (v) => v === 'disabled' ? 'disabled' : 'active'], ['perms', 'perms', (v) => JSON.stringify((Array.isArray(v) ? v : []).filter((p) => PERMS.includes(p)))]]) if (body[k] !== undefined) { sets.push(`${col}=?`); args.push(f(body[k])) }
          if (body.password) { sets.push('password_hash=?'); args.push(hashPassword(String(body.password))) }
          if (sets.length) try { await c.execute({ sql: `UPDATE admins SET ${sets.join(',')} WHERE id=?`, args: [...args, id] }) } catch { fail(409, 'That email is already used.') }
          return send(res, 200, { ok: true })
        }
        if (m === 'DELETE' && seg[2]) { await c.execute({ sql: "DELETE FROM admins WHERE id=? AND role NOT IN ('super','developer')", args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      }
    }
    return send(res, 404, { error: 'Not found' })
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.code, { error: e.message, ...(e.fields ? { fields: e.fields } : {}) })
    console.error(e)
    if (/LibsqlError|fetch failed|ECONN|ETIMEDOUT|ENOTFOUND|SERVER_ERROR|network|timed? ?out/i.test(String(e?.name) + ' ' + String(e?.message))) { res.setHeader('Retry-After', '3'); return send(res, 503, { error: 'The shop is having a short hiccup. Please try again in a few seconds.' }) }
    return send(res, 500, { error: 'Server error. Check the database connection.' })
  }
}
