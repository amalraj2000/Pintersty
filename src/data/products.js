export const BRAND = { name: 'Pintersty', tagline: 'Every gift tells a story', logoWord: 'PINTERSTEY' }
import { defaultSettings, defaultCategories, defaultProducts } from './seed.js'
export { defaultSettings }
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
  FREE_SHIP = Number(settings.freeShip) || 1000; SHIP_FEE = Number(settings.shipFee) || 0
  GIFT_TIERS = [FREE_SHIP]
}
setSettings()

// colour names a product offers (admin stores {name,hex} or plain strings)
export const colorNames = (p) => (Array.isArray(p?.colors) ? p.colors : []).map((c) => (typeof c === 'string' ? c : (c.name || c.hex))).filter(Boolean)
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
export const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const priceBands = [99, 149, 249, 499, 999, 1499]
export const testimonials = [
  ['Aarya S.', 'Mumbai', 'The pens are SO cute and arrived beautifully packed. Already ordered again!'],
  ['Meera K.', 'Bengaluru', 'Got the blind box for my sister’s birthday — she screamed with joy. 10/10.'],
  ['Nisha P.', 'Chennai', 'My desk looks like a dream now. Quality is way better than I expected.'],
  ['Riya D.', 'Delhi', 'Fast delivery and super cute packaging. Pintersty never disappoints.'],
]
export const reels = [['🍓', 'Strawberry haul', '#ffd6e8'], ['🧸', 'Plushie unboxing', '#e4dcff'], ['✏️', 'Desk setup tour', '#d9f3e4'], ['🎁', 'Gift wrap ideas', '#ffe9c7'], ['🍦', 'Cute pen test', '#d6ecff']]
export const posts = [
  { slug: 'cute-desk-setup', title: '5 ways to make your desk irresistibly cute', emoji: '🪴', date: 'Dec 2, 2026', body: ['A cute desk makes work feel like play. Start with a pastel organizer, add a mini lamp, and finish with a plushie guard.', 'Keep your most-used pens in a fun holder and rotate stickers on your notebook each month.'] },
  { slug: 'gift-guide-under-499', title: 'Gift guide: thoughtful presents under ₹499', emoji: '🎁', date: 'Nov 20, 2026', body: ['You don’t need to spend a lot to make someone smile. Think scrunchie trios, mochi squishies and bow charms.', 'Bundle two or three items together to reach ₹1,000 and unlock free shipping!'] },
  { slug: 'journaling-for-beginners', title: 'Journaling for beginners: what you actually need', emoji: '📓', date: 'Nov 5, 2026', body: ['All you need is a diary, a gel pen and a handful of stickers. Start with three lines a day.', 'Decorate only when it feels fun — there are no rules.'] },
]
