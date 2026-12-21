import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { verifyPaymentSignature, verifyWebhookSignature, rzpEnabled } from '../server/razorpay.js'
import { couponDiscount } from '../server/coupons.js'

test('payment signature: only the real HMAC of order|payment is accepted', () => {
  const sig = crypto.createHmac('sha256', 's3cret').update('order_A|pay_B').digest('hex')
  assert.equal(verifyPaymentSignature('order_A', 'pay_B', sig, 's3cret'), true)
  assert.equal(verifyPaymentSignature('order_A', 'pay_C', sig, 's3cret'), false)
  assert.equal(verifyPaymentSignature('order_X', 'pay_B', sig, 's3cret'), false)
  assert.equal(verifyPaymentSignature('order_A', 'pay_B', 'deadbeef', 's3cret'), false)
  assert.equal(verifyPaymentSignature('order_A', 'pay_B', sig, ''), false)
})

test('webhook signature is checked over the exact raw body', () => {
  const body = '{"event":"payment.captured"}', sig = crypto.createHmac('sha256', 'wh').update(body).digest('hex')
  assert.equal(verifyWebhookSignature(body, sig, 'wh'), true)
  assert.equal(verifyWebhookSignature(body + ' ', sig, 'wh'), false)
  assert.equal(verifyWebhookSignature(body, sig, ''), false)
})

test('online payment is off without keys', () => {
  const k = [process.env.RAZORPAY_KEY_ID, process.env.RAZORPAY_KEY_SECRET]
  delete process.env.RAZORPAY_KEY_ID; delete process.env.RAZORPAY_KEY_SECRET
  assert.equal(rzpEnabled(), false)
  if (k[0]) process.env.RAZORPAY_KEY_ID = k[0]; if (k[1]) process.env.RAZORPAY_KEY_SECRET = k[1]
})

test('coupon rules: percent with cap, flat, minimum, expiry, usage limit, paused', () => {
  const cp = { code: 'X', type: 'percent', value: 10, minOrder: 500, maxDiscount: 50, usageLimit: 2, used: 0, expires: '', active: true }
  assert.deepEqual(couponDiscount(cp, 1000), { ok: true, discount: 50 })
  assert.equal(couponDiscount(cp, 300).ok, false)
  assert.deepEqual(couponDiscount({ ...cp, type: 'flat', value: 200, maxDiscount: 0 }, 600), { ok: true, discount: 200 })
  assert.equal(couponDiscount({ ...cp, expires: '2020-01-01' }, 1000).ok, false)
  assert.equal(couponDiscount({ ...cp, used: 2 }, 1000).ok, false)
  assert.equal(couponDiscount({ ...cp, active: false }, 1000).ok, false)
  assert.equal(couponDiscount(null, 1000).ok, false)
})
