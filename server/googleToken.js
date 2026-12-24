import crypto from 'node:crypto'

// Google sign-in: check the ID token on OUR server (signature + claims) instead of asking Google about every login.
// Google's public signing keys are kept in memory (for as long as Google says they are good) and shared by all requests, so a login costs no network round trip.
const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const g = globalThis
const mem = (g.__ptGoogleKeys ??= { keys: new Map(), exp: 0, p: null })

async function refreshKeys() {
  if (mem.p) return mem.p // concurrent logins share one download
  mem.p = (async () => {
    const r = await fetch(CERTS_URL, { signal: AbortSignal.timeout(6000) })
    if (!r.ok) throw new Error('certs ' + r.status)
    const ttl = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1]) || 3600
    const { keys } = await r.json()
    const next = new Map()
    for (const k of keys || []) { try { next.set(k.kid, crypto.createPublicKey({ key: k, format: 'jwk' })) } catch { /* skip an unreadable key */ } }
    if (!next.size) throw new Error('no keys')
    mem.keys = next
    mem.exp = Date.now() + Math.min(Math.max(ttl, 300), 43200) * 1000
  })().finally(() => { mem.p = null })
  return mem.p
}
export async function googleKey(kid) {
  if (!mem.keys.size || Date.now() > mem.exp) { try { await refreshKeys() } catch (e) { if (!mem.keys.size) throw e } } // keep serving the last good keys if Google is unreachable
  let k = mem.keys.get(kid)
  if (!k && Date.now() - (mem.lastForce || 0) > 60000) { mem.lastForce = Date.now(); await refreshKeys(); k = mem.keys.get(kid) } // Google rotated keys
  return k
}

// returns the token's claims when it is genuine and meant for this site, otherwise null (callers may then fall back to Google's tokeninfo)
export async function verifyGoogleIdToken(cred, clientId, keyFor = googleKey) {
  try {
    const [h, p, s] = String(cred).split('.')
    if (!h || !p || !s) return null
    const head = JSON.parse(Buffer.from(h, 'base64url').toString())
    if (head.alg !== 'RS256' || !head.kid) return null
    const key = await keyFor(head.kid)
    if (!key) return null
    if (!crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), key, Buffer.from(s, 'base64url'))) return null
    const c = JSON.parse(Buffer.from(p, 'base64url').toString())
    if (c.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss)) return null
    if (Number(c.exp) * 1000 < Date.now() - 30000 || Number(c.iat) * 1000 > Date.now() + 300000) return null
    return c
  } catch { return null }
}
