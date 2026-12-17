export const BRAND = { name: 'Pintersty', tagline: 'Every gift tells a story', logoWord: 'PINTERSTEY' }
export const FREE_SHIP = 1499
export const GIFT_TIERS = [999, 1499]

export const categories = [
  { slug: 'kawaii-stationery', name: 'Kawaii Stationery', emoji: '✏️', color: '#ffd6e8', subs: ['Diaries & Journals', 'Stickers', 'Pens', 'Pencils', 'Erasers', 'Highlighters', 'Sticky Notes', 'Pencil Cases'] },
  { slug: 'desk-corner', name: 'Kawaii Desk Corner', emoji: '🪴', color: '#d9f3e4', subs: ['Desk Organizers', 'Pen Holders', 'Phone Holders', 'Desk Lamps', 'Piggy Banks'] },
  { slug: 'essentials', name: 'Kawaii Essentials', emoji: '🎒', color: '#ffe9c7', subs: ['Backpacks', 'Tote Bags', 'Sling Bags', 'Wallets', 'Coffee Mugs', 'Lunch Boxes'] },
  { slug: 'toys-collectibles', name: 'Toys & Collectibles', emoji: '🧸', color: '#e4dcff', subs: ['Plushies', 'Blind Boxes', 'Slime & Squishy', 'Board Games'] },
  { slug: 'makeup', name: 'Makeup', emoji: '💄', color: '#ffd0d6', subs: ['Lip Care', 'Face Tools', 'Scrunchies', 'Mirrors'] },
  { slug: 'accessories', name: 'Kawaii Accessories', emoji: '🎀', color: '#d6ecff', subs: ['Keychains', 'Bag Charms', 'Phone Charms', 'Jewelry Boxes'] },
  { slug: 'cozy-essentials', name: 'Cozy Essentials', emoji: '🕯️', color: '#fff3bf', subs: ['Candles', 'Hot Water Bags', 'Hand Fans', 'Blankets'] },
]

// [name, category, price, mrp, emoji, flags (n=new p=popular g=gift s=soldout)]
const raw = [
  ['Strawberry Milk Gel Pen Set', 'kawaii-stationery', 99, 149, '🍓', 'np'],
  ['Micky Ice Cream Pen', 'kawaii-stationery', 49, 99, '🍦', 'p'],
  ['Cloud Sticky Notes', 'kawaii-stationery', 79, 99, '☁️', 'n'],
  ['Bunny Spiral Diary', 'kawaii-stationery', 249, 329, '🐰', 'pg'],
  ['Pastel Highlighter Trio', 'kawaii-stationery', 129, 179, '🖍️', 'n'],
  ['Cat Paw Eraser Pack', 'kawaii-stationery', 59, 79, '🐾', 'p'],
  ['Sushi Pencil Case', 'kawaii-stationery', 199, 299, '🍣', 'pg'],
  ['Sticker Book – Sweet Treats', 'kawaii-stationery', 149, 199, '🧁', 'n'],
  ['Chocolate Bar Desk Organizer', 'desk-corner', 299, 379, '🍫', 'n'],
  ['Mushroom Night Lamp', 'desk-corner', 599, 799, '🍄', 'pg'],
  ['Cat Pen Holder', 'desk-corner', 179, 249, '🐱', 'p'],
  ['Pudding Phone Stand', 'desk-corner', 149, 199, '🍮', 'n'],
  ['Piggy Coin Bank', 'desk-corner', 349, 449, '🐷', 'g'],
  ['Mini Desk Fan – Duck', 'desk-corner', 399, 549, '🦆', 'np'],
  ['Panda Backpack', 'essentials', 899, 1199, '🐼', 'pg'],
  ['Cherry Tote Bag', 'essentials', 349, 499, '🍒', 'n'],
  ['Cloud Sling Bag', 'essentials', 549, 749, '🌥️', 'p'],
  ['Bear Card Holder Wallet', 'essentials', 249, 349, '🐻', 'n'],
  ['Frog Coffee Mug', 'essentials', 299, 399, '🐸', 'pg'],
  ['Bento Lunch Box – Rabbit', 'essentials', 449, 599, '🍱', 'p'],
  ['Strawberry Plushie', 'toys-collectibles', 349, 500, '🍓', 's'],
  ['Mystery Blind Box – Garden Pals', 'toys-collectibles', 399, 499, '🎁', 'npg'],
  ['Squishy Mochi Cat', 'toys-collectibles', 129, 199, '🍡', 'p'],
  ['Slime Jar – Cotton Candy', 'toys-collectibles', 99, 149, '🍭', 'n'],
  ['Cozy Cafe Board Game', 'toys-collectibles', 699, 899, '🎲', 'g'],
  ['Comb + Mirror Set', 'makeup', 99, 299, '🪞', 'p'],
  ['Peach Lip Balm Duo', 'makeup', 149, 199, '🍑', 'n'],
  ['Satin Scrunchie Trio', 'makeup', 129, 179, '🎀', 'p'],
  ['Face Roller – Rose Quartz', 'makeup', 499, 699, '🌹', 'g'],
  ['Heart Keychain', 'accessories', 79, 129, '💗', 'p'],
  ['Bow Bag Charm', 'accessories', 149, 219, '🎀', 'n'],
  ['Pearl Phone Charm', 'accessories', 199, 279, '🦪', 'n'],
  ['Trinket Jewelry Box', 'accessories', 399, 549, '💍', 'pg'],
  ['Vanilla Soy Candle', 'cozy-essentials', 449, 599, '🕯️', 'g'],
  ['Teddy Hot Water Bag', 'cozy-essentials', 599, 799, '🧸', 'pg'],
  ['Folding Hand Fan – Sakura', 'cozy-essentials', 149, 199, '🌸', 'n'],
  ['Fluffy Throw Blanket', 'cozy-essentials', 999, 1399, '🛋️', 'g'],
]

const bgs = ['#ffd6e8', '#d9f3e4', '#ffe9c7', '#e4dcff', '#d6ecff', '#fff3bf', '#ffd0d6']
export const products = raw.map(([name, category, price, mrp, emoji, f], i) => ({
  id: i + 1,
  handle: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name, category, price, mrp, emoji,
  bg: bgs[i % bgs.length],
  isNew: f.includes('n'), popular: f.includes('p'), gift: f.includes('g'), soldOut: f.includes('s'),
  rating: (4 + ((i * 7) % 10) / 10).toFixed(1),
  reviews: 12 + ((i * 37) % 180),
  description: `${name} — a little piece of joy for your desk, bag or gift stash. Cute, durable and made to be shared.`,
}))

export const byHandle = (h) => products.find((p) => p.handle === h)
export const byId = (id) => products.find((p) => p.id === id)
export const catBySlug = (s) => categories.find((c) => c.slug === s)
export const discount = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100)
export const money = (n) => 'Rs. ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const priceBands = [99, 149, 249, 499, 999, 1499]
export const testimonials = [
  ['Aarya S.', 'Mumbai', 'The pens are SO cute and arrived beautifully packed. Already ordered again!'],
  ['Meera K.', 'Bengaluru', 'Got the blind box for my sister’s birthday — she screamed with joy. 10/10.'],
  ['Nisha P.', 'Chennai', 'My desk looks like a dream now. Quality is way better than I expected.'],
  ['Riya D.', 'Delhi', 'Fast delivery and the free gift was a lovely surprise. Pintersty never disappoints.'],
]
export const reels = [['🍓', 'Strawberry haul', '#ffd6e8'], ['🧸', 'Plushie unboxing', '#e4dcff'], ['✏️', 'Desk setup tour', '#d9f3e4'], ['🎁', 'Gift wrap ideas', '#ffe9c7'], ['🍦', 'Cute pen test', '#d6ecff']]
export const posts = [
  { slug: 'cute-desk-setup', title: '5 ways to make your desk irresistibly cute', emoji: '🪴', date: 'Dec 2, 2026', body: ['A cute desk makes work feel like play. Start with a pastel organizer, add a mini lamp, and finish with a plushie guard.', 'Keep your most-used pens in a fun holder and rotate stickers on your notebook each month.'] },
  { slug: 'gift-guide-under-499', title: 'Gift guide: thoughtful presents under Rs. 499', emoji: '🎁', date: 'Nov 20, 2026', body: ['You don’t need to spend a lot to make someone smile. Think scrunchie trios, mochi squishies and bow charms.', 'Bundle two or three items together and you unlock our free gift tiers!'] },
  { slug: 'journaling-for-beginners', title: 'Journaling for beginners: what you actually need', emoji: '📓', date: 'Nov 5, 2026', body: ['All you need is a diary, a gel pen and a handful of stickers. Start with three lines a day.', 'Decorate only when it feels fun — there are no rules.'] },
]
