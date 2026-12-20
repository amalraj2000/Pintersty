// Demo data for load/UX testing.  node scripts/seed-demo.mjs        -> add
//                                  node scripts/seed-demo.mjs --remove -> delete exactly what this script added
// Every row is tagged: categories slug 'demo-*', products id>=8000000 / handle 'demo-*', customers 'demo-user-*@example.test',
// reviews id>=9000000, subscribers 'demo-sub-*@example.test'. No photos are stored (emoji fallback), so the DB stays small.
process.loadEnvFile(new URL('../.env', import.meta.url).pathname)
import crypto from 'node:crypto'
import { createClient } from '@libsql/client'
import { insProduct, insCategory, insReview, ensure } from '../server/db.js'
const c = createClient({ url: process.env.TURSO_DATABASE_URL || process.env.TURSO_URL, authToken: process.env.TURSO_AUTH_TOKEN })
const run = async (stmts) => { for (let i = 0; i < stmts.length; i += 150) await c.batch(stmts.slice(i, i + 150), 'write') }

if (process.argv.includes('--remove')) {
  await c.batch([
    { sql: "DELETE FROM reviews WHERE id >= 9000000 AND id < 10000000", args: [] },
    { sql: "DELETE FROM products WHERE id >= 8000000 AND id < 9000000 AND handle LIKE 'demo-%'", args: [] },
    { sql: "DELETE FROM categories WHERE slug LIKE 'demo-%'", args: [] },
    { sql: "DELETE FROM customers WHERE email LIKE 'demo-user-%@example.test'", args: [] },
    { sql: "DELETE FROM subscribers WHERE email LIKE 'demo-sub-%@example.test'", args: [] },
  ], 'write')
  console.log('demo data removed'); process.exit(0)
}
await ensure()
const pick = (a, i) => a[i % a.length]
const EMO = ['🧸', '🎀', '🌸', '🍓', '🐱', '🦄', '🍰', '⭐', '🎁', '💖', '🌈', '🧁']
const COL = ['#ffd6e8', '#e4dcff', '#d6ecff', '#d9f3e4', '#fff3bf', '#ffe9c7', '#fde2e8', '#d8e8ff']
const ADJ = ['Cute', 'Fluffy', 'Sparkly', 'Mini', 'Pastel', 'Dreamy', 'Kawaii', 'Cozy', 'Happy', 'Sweet']
const NOUN = ['Plush', 'Keychain', 'Mug', 'Notebook', 'Pen Set', 'Lamp', 'Pouch', 'Sticker Pack', 'Charm', 'Bottle', 'Pillow', 'Mirror']
const FIRST = ['Aanya', 'Riya', 'Meera', 'Diya', 'Isha', 'Kavya', 'Nila', 'Anu', 'Sana', 'Tara', 'Arjun', 'Rohan', 'Nikhil', 'Adil', 'Vishal']
const LAST = ['Nair', 'Menon', 'Pillai', 'Khan', 'Sharma', 'Iyer', 'Joseph', 'Thomas', 'Das', 'Reddy']
const TXT = ['Absolutely love it, so cute!', 'Great quality and fast delivery.', 'Packed beautifully, perfect gift.', 'Colour is exactly like the photo.', 'My daughter adores it.', 'Good value for the price.', 'A little smaller than I expected but lovely.', 'Will order again!']

const cats = Array.from({ length: 100 }, (_, i) => insCategory({ slug: `demo-cat-${String(i + 1).padStart(3, '0')}`, name: `Demo ${pick(ADJ, i)} ${pick(NOUN, i * 7)} Land ${i + 1}`, emoji: pick(EMO, i), color: pick(COL, i), subs: [], status: 'active' }, 1000 + i))
await run(cats); console.log('categories 100')

const prods = Array.from({ length: 2000 }, (_, i) => insProduct({
  id: 8000000 + i + 1, handle: `demo-product-${i + 1}`, name: `${pick(ADJ, i)} ${pick(NOUN, i * 5)} ${i + 1}`,
  category: `demo-cat-${String((i % 100) + 1).padStart(3, '0')}`, price: 49 + ((i * 37) % 950), mrp: 99 + ((i * 37) % 950) + 50, stock: 5 + (i % 60),
  emoji: pick(EMO, i), description: 'Demo product used for testing. Soft, pretty and gift-ready.', status: 'active', isNew: i % 9 === 0, popular: i % 11 === 0, gift: i % 13 === 0,
  bg: pick(COL, i), rating: (3.8 + (i % 13) / 10).toFixed(1), reviews: 0, images: [], colors: [],
}))
await run(prods); console.log('products 2000')

const hash = `${'00'.repeat(16)}:${crypto.randomBytes(32).toString('hex')}` // unusable password: nobody can log in as a demo user
const users = Array.from({ length: 500 }, (_, i) => ({ sql: 'INSERT OR IGNORE INTO customers (id,name,email,phone,password_hash,status,created) VALUES (?,?,?,?,?,?,?)', args: [7000000 + i + 1, `${pick(FIRST, i)} ${pick(LAST, i * 3)}`, `demo-user-${i + 1}@example.test`, `98${String(10000000 + i * 7919).slice(0, 8)}`, hash, 'active', new Date(Date.now() - i * 36e5).toISOString()] }))
await run(users); console.log('customers 500')

const revs = Array.from({ length: 4000 }, (_, i) => insReview({ id: 9000000 + i + 1, productId: 8000000 + ((i * 7) % 2000) + 1, name: `${pick(FIRST, i * 3)} ${pick(LAST, i)}`, rating: [5, 5, 5, 4, 4, 3, 5, 4, 2, 5][i % 10], text: pick(TXT, i), date: new Date(Date.now() - i * 6e5).toISOString(), status: i % 10 < 7 ? 'approved' : i % 10 < 9 ? 'pending' : 'rejected' }))
await run(revs); console.log('reviews 4000')

const subs = Array.from({ length: 1500 }, (_, i) => ({ sql: 'INSERT OR IGNORE INTO subscribers (email,date,source) VALUES (?,?,?)', args: [`demo-sub-${i + 1}@example.test`, new Date(Date.now() - i * 9e5).toISOString(), 'demo'] }))
await run(subs); console.log('subscribers 1500')
for (const [t, w] of [['categories', "slug LIKE 'demo-%'"], ['products', "handle LIKE 'demo-%'"], ['customers', "email LIKE 'demo-user-%'"], ['reviews', 'id >= 9000000 AND id < 10000000'], ['subscribers', "email LIKE 'demo-sub-%'"]]) console.log(t, (await c.execute(`SELECT COUNT(*) n FROM ${t} WHERE ${w}`)).rows[0].n)
