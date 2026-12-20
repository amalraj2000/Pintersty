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
