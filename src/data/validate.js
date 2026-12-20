// Checkout validation shared by the browser (instant feedback) and the server (the source of truth).
// Pure functions only: no DOM, no Node APIs.

const NAME_RE = /^[\p{L}][\p{L}\p{M} .'’-]*$/u
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/
const squash = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()

export const PAYMENTS = ['cod', 'online']

export const cleanPhone = (v) => {
  let d = String(v ?? '').replace(/[\s\-().]/g, '')
  if (/^\+91/.test(d)) d = d.slice(3)
  else if (/^91\d{10}$/.test(d)) d = d.slice(2)
  else if (/^0\d{10}$/.test(d)) d = d.slice(1)
  return d
}

// one rule per field: returns an error message, or '' when fine. Takes the raw value.
export const rules = {
  name(v) {
    const s = squash(v)
    if (!s) return 'Please enter your full name.'
    if (s.length < 2) return 'Name is too short.'
    if (s.length > 60) return 'Name can be at most 60 characters.'
    if (!NAME_RE.test(s)) return 'Name can only have letters, spaces and . \' -'
    return ''
  },
  email(v) {
    const s = String(v ?? '').trim()
    if (!s) return 'Please enter your email.'
    if (s.length > 120 || !EMAIL_RE.test(s) || s.includes('..')) return 'Enter a valid email, like name@example.com.'
    return ''
  },
  phone(v) {
    if (!String(v ?? '').trim()) return 'Please enter your mobile number.'
    if (!/^[6-9]\d{9}$/.test(cleanPhone(v))) return 'Enter a valid 10-digit mobile number.'
    return ''
  },
  address(v) {
    const s = squash(v)
    if (!s) return 'Please enter your delivery address.'
    if (s.length < 10) return 'Add a little more detail (house no., street, area).'
    if (s.length > 250) return 'Address can be at most 250 characters.'
    return ''
  },
  city(v) {
    const s = squash(v)
    if (!s) return 'Please enter your city.'
    if (s.length < 2 || s.length > 60 || !NAME_RE.test(s)) return 'Enter a valid city name.'
    return ''
  },
  pincode(v) {
    const s = String(v ?? '').replace(/\s/g, '')
    if (!s) return 'Please enter your PIN code.'
    if (!/^[1-9]\d{5}$/.test(s)) return 'PIN code must be 6 digits.'
    return ''
  },
  payment(v) { return PAYMENTS.includes(v) ? '' : 'Choose a payment method.' },
  code(v) { const s = String(v ?? '').trim(); return !s || /^[A-Za-z0-9_-]{1,20}$/.test(s) ? '' : 'That discount code looks invalid.' },
}

export const CUSTOMER_FIELDS = ['name', 'email', 'phone', 'address', 'city', 'pincode']

// validate + normalise a whole checkout. Returns { ok, errors: {field: msg}, customer, payment, code }
export function validateCheckout({ customer = {}, payment, code } = {}) {
  const errors = {}
  for (const f of CUSTOMER_FIELDS) { const m = rules[f](customer?.[f]); if (m) errors[f] = m }
  const pm = rules.payment(payment); if (pm) errors.payment = pm
  const cm = rules.code(code); if (cm) errors.code = cm
  const clean = {
    name: squash(customer?.name), email: String(customer?.email ?? '').trim().toLowerCase(), phone: cleanPhone(customer?.phone),
    address: squash(customer?.address), city: squash(customer?.city), pincode: String(customer?.pincode ?? '').replace(/\s/g, ''),
  }
  return { ok: !Object.keys(errors).length, errors, customer: clean, payment, code: String(code ?? '').trim() }
}

export const ADDRESS_FIELDS = ['name', 'phone', 'address', 'city', 'pincode']
// a saved delivery address (no email): same field rules as checkout
export function validateAddress(a = {}) {
  const errors = {}
  for (const f of ADDRESS_FIELDS) { const m = rules[f](a?.[f]); if (m) errors[f] = m }
  const clean = { name: squash(a?.name), phone: cleanPhone(a?.phone), address: squash(a?.address), city: squash(a?.city), pincode: String(a?.pincode ?? '').replace(/\s/g, '') }
  return { ok: !Object.keys(errors).length, errors, address: clean }
}
