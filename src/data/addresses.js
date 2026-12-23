import { api } from '../api.js'

// Saved delivery addresses, cached per customer so checkout can show them instantly (then refresh quietly in the background).
const key = (email) => 'pt_addrs_' + String(email || '').toLowerCase()
export const cachedAddrs = (email) => { try { return JSON.parse(localStorage.getItem(key(email)) || 'null') } catch { return null } }
export const saveAddrsCache = (email, list) => { try { localStorage.setItem(key(email), JSON.stringify(list || [])) } catch { /* quota */ } }
export const clearAddrsCache = () => { try { Object.keys(localStorage).filter((k) => k.startsWith('pt_addrs_')).forEach((k) => localStorage.removeItem(k)) } catch { /* ignore */ } }
const inflight = new Map() // one request per customer at a time: the login prefetch and the checkout page share it
export const fetchAddrs = (email) => {
  const k = key(email)
  if (inflight.has(k)) return inflight.get(k)
  const p = api('/api/customer/addresses', { customer: true }).then((r) => { const l = r.addresses || []; saveAddrsCache(email, l); return l }).finally(() => inflight.delete(k))
  inflight.set(k, p)
  return p
}
