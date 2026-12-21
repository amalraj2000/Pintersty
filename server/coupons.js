// Coupon rules in one place: used by the public "apply code" check, by order placement and (via the same shape) by the admin list.
export const mapCoupon = (r) => ({
  code: r.code, type: r.type, value: Number(r.value), minOrder: Number(r.min_order || 0), maxDiscount: Number(r.max_discount || 0),
  usageLimit: Number(r.usage_limit || 0), used: Number(r.used || 0), expires: r.expires || '', active: !!r.active, created: r.created,
})

export const couponLabel = (cp) => (cp.type === 'percent' ? `${cp.value}% off` : `₹${cp.value} off`)

// -> { ok: true, discount } or { ok: false, error }
export function couponDiscount(cp, subtotal, now = Date.now()) {
  if (!cp || !cp.active) return { ok: false, error: 'That discount code is not valid.' }
  if (cp.expires && now > new Date(`${cp.expires}T23:59:59`).getTime()) return { ok: false, error: 'That discount code has expired.' }
  if (cp.usageLimit > 0 && cp.used >= cp.usageLimit) return { ok: false, error: 'That discount code has been fully used.' }
  if (cp.minOrder > 0 && subtotal < cp.minOrder) return { ok: false, error: `Add items worth ₹${cp.minOrder} or more to use this code.` }
  let d = cp.type === 'percent' ? Math.round((subtotal * cp.value) / 100) : cp.value
  if (cp.type === 'percent' && cp.maxDiscount > 0) d = Math.min(d, cp.maxDiscount)
  d = Math.max(0, Math.min(Math.round(d), Math.floor(subtotal)))
  return d > 0 ? { ok: true, discount: d } : { ok: false, error: 'That discount code does not apply to this cart.' }
}

export const cleanCouponBody = (b = {}) => {
  const code = String(b.code || '').trim().toUpperCase()
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return { error: 'Code must be 3–20 letters, numbers, - or _.' }
  const type = b.type === 'flat' ? 'flat' : 'percent'
  const value = Number(b.value)
  if (!Number.isFinite(value) || value <= 0) return { error: 'Enter a discount value above 0.' }
  if (type === 'percent' && value > 100) return { error: 'A percentage discount cannot be more than 100.' }
  if (value > 1e6) return { error: 'That discount value is too large.' }
  const num = (v, max) => { const n = Number(v || 0); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null }
  const minOrder = num(b.minOrder, 1e7), maxDiscount = num(b.maxDiscount, 1e7), usageLimit = num(b.usageLimit, 1e7)
  if (minOrder === null || maxDiscount === null || usageLimit === null) return { error: 'Limits must be numbers (0 means no limit).' }
  const expires = String(b.expires || '').trim()
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return { error: 'Expiry must be a date.' }
  return { coupon: { code, type, value, minOrder, maxDiscount: type === 'percent' ? maxDiscount : 0, usageLimit: Math.floor(usageLimit), expires, active: b.active !== false } }
}
