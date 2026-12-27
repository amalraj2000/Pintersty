// Order e-mails over SMTP (Gmail app password, Brevo, Resend SMTP, ...). Completely optional: with no MAIL_USER / MAIL_PASS nothing is sent.
//   MAIL_USER  mailbox / SMTP login          MAIL_PASS  its (app) password
//   MAIL_HOST  default smtp.gmail.com        MAIL_PORT  default 465 (SSL)
//   MAIL_FROM  display name + address, default "Pinterstey <MAIL_USER>"      MAIL_REPLY_TO  optional
import nodemailer from 'nodemailer'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const mailEnabled = () => !!(process.env.MAIL_USER && process.env.MAIL_PASS)

let tp
const transport = () => tp || (tp = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.MAIL_PORT) || 465,
  secure: (Number(process.env.MAIL_PORT) || 465) === 465,
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
  connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 8000,
}))

export function orderEmail(o) {
  const c = o.customer || {}
  const rows = (o.items || []).map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #f6d6e2">${esc(i.name)}${i.color ? ` <span style="color:#a07a89">(${esc(i.color)})</span>` : ''} × ${esc(i.qty)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #f6d6e2">${inr(Number(i.price) * Number(i.qty))}</td></tr>`).join('')
  const paid = o.payment === 'online'
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#4a1230">
<h2 style="color:#e72a7b;margin:0 0 4px">Thank you for your order, ${esc(String(c.name || '').split(' ')[0] || 'friend')}! 💗</h2>
<p style="margin:0 0 16px;color:#7a5568">Order <b>#${esc(o.id)}</b> is confirmed${paid ? ' and your payment is received' : '. You will pay cash on delivery'}.</p>
<table width="100%" cellspacing="0" style="border-collapse:collapse;font-size:14px">${rows}
${Number(o.discount) > 0 ? `<tr><td style="padding:8px 0">Discount</td><td align="right">− ${inr(o.discount)}</td></tr>` : ''}
<tr><td style="padding:10px 0;font-weight:bold">Total</td><td align="right" style="font-weight:bold;color:#e72a7b">${inr(o.total)}</td></tr></table>
${c.giftWrap ? '<p style="margin:12px 0 0">🎁 We will gift wrap your parcel.</p>' : ''}
<p style="margin:16px 0 4px;font-weight:bold">Delivering to</p>
<p style="margin:0;color:#7a5568;font-size:14px">${esc(c.name)}<br>${esc(c.address)}, ${esc(c.city)} ${esc(c.pincode)}<br>${esc(c.phone)}</p>
<p style="margin:20px 0 0;font-size:13px;color:#a07a89">We will let you know when it ships. Just reply to this email if you need any help.</p></div>`
  const text = `Thank you for your order! Order #${o.id} is confirmed.\n\n` + (o.items || []).map((i) => `- ${i.name}${i.color ? ' (' + i.color + ')' : ''} x ${i.qty}  ${inr(Number(i.price) * Number(i.qty))}`).join('\n') + `\n\nTotal: ${inr(o.total)}\nPayment: ${paid ? 'paid online' : 'cash on delivery'}\n\nDelivering to: ${c.name}, ${c.address}, ${c.city} ${c.pincode}`
  return { subject: `Your Pinterstey order #${o.id} is confirmed`, html, text }
}

// never throws and never takes long: a mail problem must not break an order
export async function sendOrderEmail(o) {
  try {
    const to = String(o?.customer?.email || '').trim()
    if (!mailEnabled() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return false
    const m = orderEmail(o)
    await Promise.race([
      transport().sendMail({ from: process.env.MAIL_FROM || `Pinterstey <${process.env.MAIL_USER}>`, to, replyTo: process.env.MAIL_REPLY_TO || undefined, ...m }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('mail timeout')), 9000)),
    ])
    return true
  } catch (e) { console.error('order email failed:', e.message); return false }
}
