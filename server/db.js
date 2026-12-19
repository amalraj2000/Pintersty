import { createClient } from '@libsql/client'
import crypto from 'node:crypto'
import { defaultSettings, defaultCategories, defaultProducts, seedReviews } from '../src/data/seed.js'

const g = globalThis
const isPlaceholder = (v) => !v || /paste-your|your-.*-here|example/i.test(v)


export const db = () => {
  if (!g.__pinterstyDb) {
    const url = process.env.TURSO_DATABASE_URL?.trim()
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim()

    if (url && !isPlaceholder(authToken)) {
      g.__pinterstyDb = createClient({
        url,
        authToken,
      })
    } else {
      console.warn(
        '[AI Studio] Turso not configured — using in-memory libSQL database'
      )
      g.__pinterstyDb = createClient({ url: ':memory:' })
    }
  }

  return g.__pinterstyDb
}


export const hashPassword = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}` }
export const checkPassword = (pw, stored) => {
  const [salt, hash] = String(stored).split(':')
  if (!salt || !hash) return false
  const a = Buffer.from(crypto.scryptSync(pw, salt, 32).toString('hex')); const b = Buffer.from(hash)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categories (slug TEXT PRIMARY KEY, name TEXT NOT NULL, emoji TEXT, color TEXT, subs TEXT DEFAULT '[]', status TEXT DEFAULT 'active', position INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category TEXT, price REAL NOT NULL, mrp REAL, stock INTEGER DEFAULT 0, emoji TEXT, image TEXT, description TEXT, is_new INTEGER DEFAULT 0, popular INTEGER DEFAULT 0, gift INTEGER DEFAULT 0, status TEXT DEFAULT 'active', bg TEXT, rating TEXT DEFAULT '4.5', reviews INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, date TEXT NOT NULL, status TEXT DEFAULT 'Processing', payment TEXT, total REAL, discount REAL DEFAULT 0, customer TEXT DEFAULT '{}', items TEXT DEFAULT '[]', tracking TEXT DEFAULT '{}')`,
  `CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY, product_id INTEGER, name TEXT, rating INTEGER, text TEXT, date TEXT, status TEXT DEFAULT 'pending')`,
  `CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '', password_hash TEXT NOT NULL, status TEXT DEFAULT 'active', created TEXT)`,
  `CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '', password_hash TEXT NOT NULL, role TEXT DEFAULT 'sub', perms TEXT DEFAULT '[]', status TEXT DEFAULT 'active', created TEXT)`,
]
export const PERMS = ['orders', 'products', 'categories', 'reviews', 'settings']

const insProduct = (p) => ({
  sql: `INSERT OR REPLACE INTO products (id,handle,name,category,price,mrp,stock,emoji,image,description,is_new,popular,gift,status,bg,rating,reviews) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  args: [p.id, p.handle, p.name, p.category, p.price, p.mrp ?? p.price, p.stock ?? 0, p.emoji ?? '', p.image ?? '', p.description ?? '', p.isNew ? 1 : 0, p.popular ? 1 : 0, p.gift ? 1 : 0, p.status ?? 'active', p.bg ?? '#ffd6e8', String(p.rating ?? '4.5'), p.reviews ?? 0],
})
const insCategory = (c, i = 0) => ({ sql: `INSERT OR REPLACE INTO categories (slug,name,emoji,color,subs,status,position) VALUES (?,?,?,?,?,?,?)`, args: [c.slug, c.name, c.emoji ?? '', c.color ?? '#ffd6e8', JSON.stringify(c.subs ?? []), c.status ?? 'active', c.position ?? i] })
export { insProduct, insCategory }

export function ensure() {
  if (!g.__pinterstyReady) g.__pinterstyReady = (async () => {
    let c = db()
    try {
      await c.batch(SCHEMA, 'write')
    } catch (e) {
      if (process.env.TURSO_DATABASE_URL) {
        console.warn('[AI Studio] Turso connection failed — falling back to in-memory libSQL database:', e.message)
        g.__pinterstyDb = createClient({ url: ':memory:' })
        c = g.__pinterstyDb
        await c.batch(SCHEMA, 'write')
      } else {
        throw e
      }
    }
    const [cats, set] = await Promise.all([c.execute('SELECT COUNT(*) n FROM categories'), c.execute('SELECT COUNT(*) n FROM settings')])
    const stmts = []
    if (!Number(cats.rows[0].n)) {
      defaultCategories.forEach((x, i) => stmts.push(insCategory(x, i)))
      defaultProducts.forEach((p) => stmts.push(insProduct(p)))
      seedReviews.forEach((r) => stmts.push({ sql: 'INSERT OR REPLACE INTO reviews (id,product_id,name,rating,text,date,status) VALUES (?,?,?,?,?,?,?)', args: [r.id, r.productId, r.name, r.rating, r.text, r.date, r.status] }))
    }
    if (!Number(set.rows[0].n)) stmts.push({ sql: 'INSERT INTO settings (key,value) VALUES (?,?)', args: ['site', JSON.stringify(defaultSettings)] })
    if (stmts.length) await c.batch(stmts, 'write')
  })().catch((e) => { g.__pinterstyReady = null; throw e })
  return g.__pinterstyReady
}

// ---- row mappers
export const mapProduct = (r) => ({ id: Number(r.id), handle: r.handle, name: r.name, category: r.category, price: Number(r.price), mrp: Number(r.mrp ?? r.price), stock: Number(r.stock), emoji: r.emoji, image: r.image || '', description: r.description, isNew: !!r.is_new, popular: !!r.popular, gift: !!r.gift, status: r.status, bg: r.bg, rating: r.rating, reviews: Number(r.reviews) })
export const mapCategory = (r) => ({ slug: r.slug, name: r.name, emoji: r.emoji, color: r.color, subs: JSON.parse(r.subs || '[]'), status: r.status })
export const mapOrder = (r) => ({ id: r.id, date: r.date, status: r.status, payment: r.payment, total: Number(r.total), discount: Number(r.discount || 0), customer: JSON.parse(r.customer || '{}'), items: JSON.parse(r.items || '[]'), tracking: JSON.parse(r.tracking || '{}') })
export const mapReview = (r) => ({ id: Number(r.id), productId: Number(r.product_id), name: r.name, rating: Number(r.rating), text: r.text, date: r.date, status: r.status })
export const mapAdmin = (r) => ({ id: Number(r.id), name: r.name, email: r.email, phone: r.phone, role: r.role, perms: JSON.parse(r.perms || '[]'), status: r.status, created: r.created })

export const mapCustomer = (r) => ({ id: Number(r.id), name: r.name, email: r.email, phone: r.phone || '', status: r.status, created: r.created })
