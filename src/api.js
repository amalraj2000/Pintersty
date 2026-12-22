const TOKEN_KEY = 'pt_admin_token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

const CKEY = 'pt_customer_token'
export const getCustomerToken = () => localStorage.getItem(CKEY)
export const setCustomerToken = (t) => (t ? localStorage.setItem(CKEY, t) : localStorage.removeItem(CKEY))

const RETRY_STATUS = [429, 502, 503, 504]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
// Reads retry twice by themselves when the shop is busy or the connection blips. Pass retries:2 for a write that is safe to repeat
// (placing an order carries an idempotency key, so a repeat can never create a second order).
export async function api(path, { method = 'GET', body, admin, customer, timeout = 15000, retries = method === 'GET' ? 2 : 0 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), timeout)
    try {
      const res = await fetch(path, {
        method, signal: ctl.signal,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(admin && getToken() ? { Authorization: `Bearer ${getToken()}` } : {}), ...(customer && getCustomerToken() ? { Authorization: `Bearer ${getCustomerToken()}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (RETRY_STATUS.includes(res.status) && attempt < retries) {
          const ra = Number(res.headers.get('Retry-After'))
          await wait(Math.min(4000, (ra > 0 ? ra * 1000 : 500 * 2 ** attempt)) + Math.random() * 300)
          continue
        }
        const e = new Error(data.error || (RETRY_STATUS.includes(res.status) ? 'We are very busy right now. Please try again in a moment.' : (res.status >= 500 ? 'Something went wrong on our side. Please try again in a moment.' : 'That did not go through. Please try again.'))); e.status = res.status; if (data.fields) e.fields = data.fields; throw e
      }
      return data
    } catch (err) {
      if (err.status) throw err // a real answer from the server (validation, 404, …)
      if (attempt < retries) { await wait(500 * 2 ** attempt + Math.random() * 300); continue } // network blip or timeout
      const e = new Error('Connection problem. Please check your internet and try again.'); e.status = 0; throw e
    } finally { clearTimeout(t) }
  }
}
