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

const PINK = '#e72a7b', INK = '#4a1230', MUTED = '#8a6577', SOFT = '#fff0f6', LINE = '#f6d6e2'
const siteBase = () => (process.env.SITE_URL || 'https://pintersty.vercel.app').trim().replace(/\/+$/, '')

// `o.items[].img` (optional, absolute https URL) shows a thumbnail; `o.shipping` is the delivery fee (0 = free)
export function orderEmail(o) {
  const c = o.customer || {}
  const site = (o.site || siteBase()).replace(/\/+$/, '')
  const first = esc(String(c.name || '').trim().split(/\s+/)[0] || 'there')
  const paid = o.payment === 'online'
  const items = o.items || []
  const subtotal = items.reduce((t, i) => t + Number(i.price) * Number(i.qty), 0)
  const discount = Number(o.discount) || 0
  const ship = o.shipping !== undefined ? Number(o.shipping) : Math.max(0, Math.round((Number(o.total) - (subtotal - discount)) * 100) / 100)
  const rows = items.map((i) => {
    const img = /^https:\/\//.test(i.img || '') ? `<img src="${esc(i.img)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;border-radius:12px;object-fit:cover;background:${SOFT}">` : `<div style="width:64px;height:64px;border-radius:12px;background:${SOFT};text-align:center;line-height:64px;font-size:26px">🎁</div>`
    return `<tr><td width="76" valign="top" style="padding:12px 0;border-bottom:1px solid ${LINE}">${img}</td>
<td valign="top" style="padding:12px 8px;border-bottom:1px solid ${LINE};font-size:15px;color:${INK}"><b>${esc(i.name)}</b><br><span style="font-size:13px;color:${MUTED}">${i.color ? esc(i.color) + ' · ' : ''}Qty ${esc(i.qty)}</span></td>
<td valign="top" align="right" style="padding:12px 0;border-bottom:1px solid ${LINE};font-size:15px;font-weight:bold;color:${INK};white-space:nowrap">${inr(Number(i.price) * Number(i.qty))}</td></tr>`
  }).join('')
  const line = (label, val, strong) => `<tr><td style="padding:5px 0;font-size:${strong ? 17 : 14}px;color:${strong ? INK : MUTED};${strong ? 'font-weight:bold;' : ''}">${label}</td><td align="right" style="padding:5px 0;font-size:${strong ? 20 : 14}px;${strong ? `font-weight:bold;color:${PINK}` : `color:${INK}`}">${val}</td></tr>`
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#fde4ee">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Your order #${esc(o.id)} is confirmed. Total ${inr(o.total)}.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fde4ee"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif;color:${INK}">
<tr><td align="center" style="padding:6px 0 18px"><a href="${esc(site)}" style="text-decoration:none"><img src="${esc(site)}/logo-pink.png" width="190" alt="Pinterstey" style="display:block;margin:0 auto;width:190px;max-width:70%;height:auto;border:0;font-size:30px;font-weight:900;color:${PINK}"></a></td></tr>
<tr><td style="background:#ffffff;border-radius:22px;overflow:hidden;box-shadow:0 6px 24px rgba(231,42,123,.12)">
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
 <tr><td align="center" style="background:${PINK};background-image:linear-gradient(135deg,#f0508f,#e72a7b);padding:30px 24px 26px">
  <div style="width:56px;height:56px;border-radius:50%;background:#ffffff;margin:0 auto 12px;line-height:56px;text-align:center;font-size:28px;color:${PINK};font-weight:bold">✓</div>
  <div style="font-size:24px;font-weight:bold;color:#ffffff">Order confirmed!</div>
  <div style="font-size:14px;color:#ffe3ef;margin-top:6px">Thank you, ${first} 💗</div>
  <div style="display:inline-block;margin-top:14px;padding:7px 16px;border-radius:99px;background:rgba(255,255,255,.22);color:#ffffff;font-size:14px;font-weight:bold;letter-spacing:.5px">Order #${esc(o.id)}</div>
 </td></tr>
 <tr><td style="padding:22px 26px 6px">
  <div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase;padding-bottom:4px">Your items</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
 </td></tr>
 <tr><td style="padding:8px 26px 18px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:2px solid ${LINE};margin-top:6px">
   ${line('Subtotal', inr(subtotal))}${discount > 0 ? line('Discount', '− ' + inr(discount)) : ''}${line('Delivery', ship > 0 ? inr(ship) : 'Free')}${line('Total', inr(o.total), true)}
  </table>
 </td></tr>
 <tr><td style="padding:0 26px 8px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
   <td valign="top" width="49%" style="background:${SOFT};border-radius:14px;padding:14px 16px">
    <div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase">Delivering to</div>
    <div style="font-size:14px;line-height:1.5;margin-top:6px;color:${INK}"><b>${esc(c.name)}</b><br>${esc(c.address)}<br>${esc(c.city)} ${esc(c.pincode)}<br>${esc(c.phone)}</div></td>
   <td width="2%"></td>
   <td valign="top" width="49%" style="background:${SOFT};border-radius:14px;padding:14px 16px">
    <div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase">Payment</div>
    <div style="font-size:14px;line-height:1.5;margin-top:6px;color:${INK}"><b>${paid ? 'Paid online ✓' : 'Cash on delivery'}</b><br>${paid ? 'Thank you, we have your payment.' : 'Please keep ' + inr(o.total) + ' ready.'}${c.giftWrap ? '<br>🎁 Gift wrapped' : ''}</div></td>
  </tr></table>
 </td></tr>
 <tr><td align="center" style="padding:22px 26px 28px">
  <a href="${esc(site)}/account/orders/${encodeURIComponent(o.id)}" style="display:inline-block;background:${PINK};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 30px;border-radius:99px">View your order</a>
  <div style="font-size:13px;color:${MUTED};margin-top:16px;line-height:1.5">We will email you again when your parcel ships.<br>Questions? Just reply to this email.</div>
 </td></tr>
 </table>
</td></tr>
<tr><td align="center" style="padding:18px 8px 4px;font-size:12px;color:${MUTED}">With love, Team Pinterstey 💗<br><a href="${esc(site)}" style="color:${PINK};text-decoration:none">${esc(site.replace(/^https?:\/\//, ''))}</a></td></tr>
</table></td></tr></table></body></html>`
  const text = `Thank you for your order, ${String(c.name || '').split(' ')[0] || 'there'}!\nOrder #${o.id} is confirmed.\n\n` + items.map((i) => `- ${i.name}${i.color ? ' (' + i.color + ')' : ''} x ${i.qty}  ${inr(Number(i.price) * Number(i.qty))}`).join('\n') + `\n\nSubtotal: ${inr(subtotal)}${discount > 0 ? '\nDiscount: -' + inr(discount) : ''}\nDelivery: ${ship > 0 ? inr(ship) : 'Free'}\nTotal: ${inr(o.total)}\nPayment: ${paid ? 'paid online' : 'cash on delivery'}\n\nDelivering to: ${c.name}, ${c.address}, ${c.city} ${c.pincode}\nView your order: ${site}/account/orders/${o.id}`
  return { subject: `Your Pinterstey order #${o.id} is confirmed 💗`, html, text }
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
