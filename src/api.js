const TOKEN_KEY = 'pt_admin_token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

const CKEY = 'pt_customer_token'
export const getCustomerToken = () => localStorage.getItem(CKEY)
export const setCustomerToken = (t) => (t ? localStorage.setItem(CKEY, t) : localStorage.removeItem(CKEY))

export async function api(path, { method = 'GET', body, admin, customer, timeout = 15000 } = {}) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), timeout)
  try {
    const res = await fetch(path, {
      method, signal: ctl.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(admin && getToken() ? { Authorization: `Bearer ${getToken()}` } : {}), ...(customer && getCustomerToken() ? { Authorization: `Bearer ${getCustomerToken()}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.status = res.status; if (data.fields) e.fields = data.fields; throw e }
    return data
  } finally { clearTimeout(t) }
}
