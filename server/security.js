// Small, dependency-free security helpers shared by the API handler.
import crypto from 'node:crypto'

// ---- images: only real raster images, never html/svg/script data
export const IMG_DATA = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/
const URL_SAFE = /^[^\s"'<>\\`]+$/
export function okImage(v) {
  if (v === undefined || v === null || v === '') return true
  if (typeof v !== 'string') return false
  if (v.startsWith('data:')) return IMG_DATA.test(v)
  if (v.startsWith('/api/media/')) return URL_SAFE.test(v)
  if (/^https?:\/\//i.test(v)) return URL_SAFE.test(v) && v.length < 2000
  if (/^\/(?!\/)/.test(v)) return URL_SAFE.test(v) && v.length < 2000
  return /^[a-z0-9_-]{1,60}$/i.test(v) // built-in preset key
}
// ---- links: https / http / site-relative / mailto / tel only (never javascript:, data:, vbscript:)
export function okLink(v) {
  if (v === undefined || v === null || v === '') return true
  if (typeof v !== 'string' || v.length > 2000) return false
  if (/[\u0000-\u001f\u007f\s"'<>\\`]/.test(v)) return false
  return /^(https?:\/\/|mailto:|tel:)/i.test(v) || /^\/(?!\/)/.test(v)
}

// ---- passwords
const COMMON = new Set(['password', 'password1', '12345678', '123456789', 'qwertyuiop', 'admin123', 'admin1234', 'letmein123', 'welcome123', 'iloveyou1'])
export function weakPassword(pw, min = 8) {
  const p = String(pw || '')
  if (p.length < min) return `Password needs ${min}+ characters.`
  if (COMMON.has(p.toLowerCase())) return 'That password is too common. Please choose a stronger one.'
  if (!(/[a-z]/i.test(p) && /[0-9]/.test(p))) return 'Use a mix of letters and numbers.'
  return ''
}

// ---- sessions: a token carries a fingerprint of the password hash, so changing/resetting a password (or disabling) kills old tokens
export const fingerprint = (hash) => crypto.createHash('sha256').update('pt:' + String(hash)).digest('base64url').slice(0, 12)

// ---- brute-force guard (per instance, best effort): lock a key for a while after repeated failures
const fails = (globalThis.__ptFails ??= new Map())
const WINDOW = 15 * 60 * 1000
export function throttled(key, max = key.startsWith('c:') || key.startsWith('a:') || key.startsWith('p:') ? 8 : 40) {
  const f = fails.get(key)
  if (!f) return 0
  if (Date.now() - f.t > WINDOW) { fails.delete(key); return 0 }
  return f.n >= max ? Math.ceil((WINDOW - (Date.now() - f.t)) / 60000) : 0
}
export function noteFail(key) {
  const f = fails.get(key)
  if (!f || Date.now() - f.t > WINDOW) fails.set(key, { n: 1, t: Date.now() })
  else f.n++
  if (fails.size > 5000) for (const [k, v] of fails) if (Date.now() - v.t > WINDOW) fails.delete(k)
}
export const clearFails = (key) => fails.delete(key)

// ---- client IP: only values the hosting platform sets itself. The left-most X-Forwarded-For entry is
// supplied by the client and can be forged, so it is never trusted (set TRUST_XFF=1 only behind your own proxy).
export function clientIp(req) {
  const h = req.headers || {}
  const platform = h['x-vercel-forwarded-for'] || h['x-real-ip'] || h['cf-connecting-ip']
  if (platform) return String(platform).split(',')[0].trim().slice(0, 64)
  if (process.env.TRUST_XFF === '1' && h['x-forwarded-for']) { const p = String(h['x-forwarded-for']).split(',').map((s) => s.trim()).filter(Boolean); return (p[p.length - 1] || '').slice(0, 64) }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64)
}

// ---- rate limiting
// Shared limiter: counters live in the database so every serverless instance sees the same numbers.
// If the database cannot be reached we fall back to a per-instance counter (never to "unlimited").
const mem = (globalThis.__ptRate ??= new Map())
function memHit(key, max, windowSec) {
  const now = Date.now()
  const e = mem.get(key)
  if (!e || e.reset <= now) { mem.set(key, { n: 1, reset: now + windowSec * 1000 }); if (mem.size > 20000) for (const [k, v] of mem) if (v.reset <= now) mem.delete(k); return { ok: true, n: 1, retry: 0 } }
  e.n++
  return { ok: e.n <= max, n: e.n, retry: Math.ceil((e.reset - now) / 1000) }
}
export const softLimit = (key, max, windowSec) => memHit('s:' + key, max, windowSec)
export async function sharedLimit(c, key, max, windowSec) {
  const now = Math.floor(Date.now() / 1000)
  try {
    const r = await c.execute({
      sql: `INSERT INTO rate_limits (k,n,reset) VALUES (?,1,?)
            ON CONFLICT(k) DO UPDATE SET n = CASE WHEN reset <= ? THEN 1 ELSE n + 1 END, reset = CASE WHEN reset <= ? THEN ? ELSE reset END
            RETURNING n, reset`,
      args: [key, now + windowSec, now, now, now + windowSec],
    })
    const n = Number(r.rows[0].n), reset = Number(r.rows[0].reset)
    if (Math.random() < 0.01) c.execute({ sql: 'DELETE FROM rate_limits WHERE reset < ?', args: [now - 3600] }).catch(() => {})
    return { ok: n <= max, n, retry: Math.max(1, reset - now) }
  } catch {
    return memHit('f:' + key, max, windowSec)
  }
}

// Per-account lockout that lives in the database, so it holds across serverless instances (the in-memory one above only sees its own instance).
export async function lockedDb(c, key, max = 8) {
  try {
    const now = Math.floor(Date.now() / 1000)
    const x = (await c.execute({ sql: 'SELECT n, reset FROM rate_limits WHERE k=?', args: [key] })).rows[0]
    return x && Number(x.reset) > now && Number(x.n) >= max ? Math.max(1, Math.ceil((Number(x.reset) - now) / 60)) : 0
  } catch { return 0 }
}
export const noteFailDb = (c, key, windowSec = 900) => sharedLimit(c, key, Infinity, windowSec)
export const clearFailsDb = (c, key) => c.execute({ sql: 'DELETE FROM rate_limits WHERE k=?', args: [key] }).catch(() => {})
