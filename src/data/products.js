export const BRAND = { name: 'Pinterstey', tagline: 'Every gift tells a story', logoWord: 'PINTERSTEY' }
import { defaultSettings, defaultCategories, defaultProducts } from './seed.js'
export { defaultSettings }
// free-gift offer (display only, nothing is stored): ₹499 → 1 gift, ₹999 → 2 gifts, ₹1499 → 3 gifts; free shipping comes from the admin setting (₹1999)
export const GIFT_STEPS = [499, 999, 1499]
export const FREE_GIFT_MIN = GIFT_STEPS[0]
export const FREE_GIFT_FROM = '2026-12-22' // orders placed on/after this date count (older orders were placed before the offer)
// gifts are counted on the amount paid for items + shipping, so the shipping charge counts too
export const giftBase = (sub) => sub + (sub === 0 || sub >= FREE_SHIP ? 0 : SHIP_FEE)
export const giftCount = (sub) => GIFT_STEPS.filter((n) => sub >= n).length
// how many free gifts did this order earn? (items total, before shipping / coupon)
export const giftsEarned = (o) => {
  if ((o?.date && String(o.date).slice(0, 10) < FREE_GIFT_FROM) || o?.status === 'Cancelled') return 0
  return giftCount(giftBase((o?.items || []).reduce((n, i) => n + Number(i.price || 0) * Number(i.qty || 0), 0)))
}
export const giftEarned = (o) => giftsEarned(o) > 0
export let settings, FREE_SHIP, SHIP_FEE, GIFT_TIERS
export function setSettings(obj = {}) {
  settings = {
    ...defaultSettings,
    ...obj,
    instagram: obj.instagram ?? defaultSettings.instagram,
    pinterest: obj.pinterest ?? defaultSettings.pinterest,
    youtube: obj.youtube ?? defaultSettings.youtube,
    facebook: obj.facebook ?? defaultSettings.facebook,
  }
  FREE_SHIP = Number(settings.freeShip) || 1999; SHIP_FEE = Number(settings.shipFee) || 0
  GIFT_TIERS = [FREE_SHIP]
}
setSettings()

// colour names a product offers (admin stores {name,hex} or plain strings)
export const colorNames = (p) => (Array.isArray(p?.colors) ? p.colors : []).map((c) => (typeof c === 'string' ? c : (c.name || c.hex))).filter(Boolean)
// every choice a product needs (colour + options like Size) is stored as one text: "Blush Pink, Size: M"
export const optionGroups = (p) => (Array.isArray(p?.options) ? p.options : []).filter((o) => o?.name && Array.isArray(o.values) && o.values.length)
export const variantComplete = (p, text) => {
  const parts = String(text || '').split(', ')
  const names = colorNames(p)
  if (names.length && !parts.some((x) => names.includes(x))) return false
  return optionGroups(p).every((o) => parts.some((x) => x.startsWith(o.name + ': ') && o.values.includes(x.slice(o.name.length + 2))))
}
export let catalogFresh = false
export const markCatalogFresh = () => { catalogFresh = true }
export let allCategories, allProducts, categories, products
export function setCatalog({ categories: cs = defaultCategories, products: ps = defaultProducts } = {}) {
  allCategories = cs.map((c) => ({ status: 'active', ...c }))
  const on = new Set(allCategories.filter((c) => c.status === 'active').map((c) => c.slug))
  allProducts = ps.map((p) => {
    const m = { status: 'active', stock: 40, ...p }
    return { ...m, soldOut: Number(m.stock) <= 0, visible: m.status === 'active' && on.has(m.category) }
  })
  categories = allCategories.filter((c) => c.status === 'active')
  products = allProducts.filter((p) => p.visible)
}
setCatalog()

export const byHandle = (h) => products.find((p) => p.handle === h)
export const byId = (id) => allProducts.find((p) => p.id === id)
export const catBySlug = (s) => allCategories.find((c) => c.slug === s)
export const discount = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100)
// "5" -> "5 days", "3-5" -> "3–5 days", "1" -> "1 day"; empty -> '' (the admin turned it off). Set in admin → Settings → Storefront bar.
export const deliveryDays = () => {
  const m = String(settings?.deliveryDays ?? '5').trim().match(/^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?$/)
  if (!m) return ''
  const a = Number(m[1]), b = m[2] ? Number(m[2]) : 0
  if (!a && !b) return ''
  return b && b !== a ? `${Math.min(a, b)}–${Math.max(a, b)} days` : `${a} ${a === 1 ? 'day' : 'days'}`
}
// countdown for one order: 5 days set, 2 days gone since the order date -> "Arriving in 3 days"
export const deliveryLeft = (orderIso) => {
  const m = String(settings?.deliveryDays ?? '5').trim().match(/^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?$/)
  const t = new Date(orderIso)
  if (!m || isNaN(t)) return null
  const total = Math.max(Number(m[1]), Number(m[2] || 0)); if (!total) return null
  const day = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5) // calendar day number in the customer's timezone
  const left = total - (day(new Date()) - day(t))
  const by = new Date(t.getTime() + total * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  const text = left > 1 ? `Arriving in ${left} days` : left === 1 ? 'Arriving tomorrow' : left === 0 ? 'Arriving today' : 'Arriving very soon'
  return { left, text, by }
}
// "only 3 left" shows from this many units down; a sold-out item can also show the date it is expected back
export const LOW_STOCK = 5
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const restockText = (p) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p?.restock || '')
  if (!m || !p.soldOut) return ''
  const d = new Date(+m[1], +m[2] - 1, +m[3]); const t = new Date(); t.setHours(0, 0, 0, 0)
  return d >= t ? `${+m[3]} ${MON[+m[2] - 1]}` : '' // a date in the past is ignored
}
export const lowStock = (p) => !p?.soldOut && Number(p?.stock) > 0 && Number(p.stock) <= LOW_STOCK
export const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const priceBands = [99, 149, 199, 249, 299, 399, 499, 699, 999, 1499, 1999]
export const testimonials = [
  ['Aarya S.', 'Mumbai', 'The pens are SO cute and arrived beautifully packed. Already ordered again!'],
  ['Meera K.', 'Bengaluru', 'Got the blind box for my sister’s birthday — she screamed with joy. 10/10.'],
  ['Nisha P.', 'Chennai', 'My desk looks like a dream now. Quality is way better than I expected.'],
  ['Riya D.', 'Delhi', 'Fast delivery and super cute packaging. Pinterstey never disappoints.'],
]
export const reels = [['🍓', 'Strawberry haul', '#ffd6e8'], ['🧸', 'Plushie unboxing', '#e4dcff'], ['✏️', 'Desk setup tour', '#d9f3e4'], ['🎁', 'Gift wrap ideas', '#ffe9c7'], ['🍦', 'Cute pen test', '#d6ecff']]
