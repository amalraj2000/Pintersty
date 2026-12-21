// Razorpay (online payments). Keys come from the environment only: RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET
// (optional RAZORPAY_WEBHOOK_SECRET for the payment.captured webhook). Without keys, online payment is simply off.
import crypto from 'node:crypto'

const keys = () => {
  const id = (process.env.RAZORPAY_KEY_ID || '').trim(), secret = (process.env.RAZORPAY_KEY_SECRET || '').trim()
  return id && secret ? { id, secret } : null
}
export const rzpEnabled = () => !!keys()
export const rzpKeyId = () => keys()?.id || ''

const hmac = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('hex')
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y) }

// the browser hands back razorpay_order_id|razorpay_payment_id signed with our secret: only Razorpay can produce it
export function verifyPaymentSignature(orderId, paymentId, signature, secret = keys()?.secret) {
  if (!secret || !orderId || !paymentId || !signature) return false
  return safeEq(hmac(secret, `${orderId}|${paymentId}`), signature)
}
export function verifyWebhookSignature(rawBody, signature, secret = process.env.RAZORPAY_WEBHOOK_SECRET) {
  if (!secret || !signature) return false
  return safeEq(hmac(secret, rawBody), signature)
}

async function call(method, path, body) {
  const k = keys(); if (!k) throw new Error('Online payment is not set up.')
  const r = await fetch(`https://api.razorpay.com/v1${path}`, {
    method, headers: { authorization: 'Basic ' + Buffer.from(`${k.id}:${k.secret}`).toString('base64'), 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.error?.description || `Razorpay error ${r.status}`)
  return j
}
// amount in rupees -> paise
export const createRzpOrder = (orderId, rupees, notes = {}) => call('POST', '/orders', { amount: Math.round(rupees * 100), currency: 'INR', receipt: orderId, notes })
// refund (all or part) of a captured payment; rupees -> paise
export const refundRzpPayment = (paymentId, rupees, notes = {}) => call('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, { amount: Math.round(rupees * 100), speed: 'normal', notes })
export const fetchRzpPayment = (paymentId) => call('GET', `/payments/${encodeURIComponent(paymentId)}`)
