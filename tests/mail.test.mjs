import test from 'node:test'
import assert from 'node:assert/strict'
import { orderEmail, sendOrderEmail, mailEnabled } from '../server/mail.js'

const order = { id: 'PT123456789', payment: 'cod', total: 709, discount: 0, customer: { name: 'Asha K', email: 'a@b.co', address: '1 <b>Rd', city: 'Kochi', pincode: '682001', phone: '9876543210', giftWrap: true }, items: [{ name: 'Plushie', qty: 2, price: 350, color: 'Mint' }] }

test('order email lists the items, total and escapes customer text', () => {
  const m = orderEmail(order)
  assert.match(m.subject, /PT123456789/)
  assert.ok(m.html.includes('₹709') && m.html.includes('Gift wrapped'))
  assert.ok(m.html.includes('1 &lt;b&gt;Rd') && !m.html.includes('1 <b>Rd'))
})

test('no mail settings means no sending and no error', async () => {
  const keep = { u: process.env.MAIL_USER, p: process.env.MAIL_PASS }
  delete process.env.MAIL_USER; delete process.env.MAIL_PASS
  assert.equal(mailEnabled(), false)
  assert.equal(await sendOrderEmail(order), false)
  if (keep.u) process.env.MAIL_USER = keep.u
  if (keep.p) process.env.MAIL_PASS = keep.p
})
