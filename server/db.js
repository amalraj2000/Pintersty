import { createClient } from '@libsql/client'
import crypto from 'node:crypto'
import { defaultSettings, defaultCategories, defaultProducts, seedReviews } from '../src/data/seed.js'

const g = globalThis
const isPlaceholder = (v) => !v || /paste-your|your-.*-here|example/i.test(v)


export const db = () => {
  if (!g.__pintersteyDb) {
    const url = process.env.TURSO_DATABASE_URL?.trim()
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim()

    if (url && !isPlaceholder(authToken)) {
      g.__pintersteyDb = createClient({
        url,
        authToken,
      })
    } else {
      console.warn(
        '[AI Studio] Turso not configured — using in-memory libSQL database'
      )
      g.__pintersteyDb = createClient({ url: ':memory:' })
    }
  }

  return g.__pintersteyDb
}


export const hashPassword = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}` }
export const checkPassword = (pw, stored) => {
  const [salt, hash] = String(stored).split(':')
  if (!salt || !hash) return false
  const a = Buffer.from(crypto.scryptSync(pw, salt, 32).toString('hex')); const b = Buffer.from(hash)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, date TEXT NOT NULL, source TEXT DEFAULT 'footer')`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categories (slug TEXT PRIMARY KEY, name TEXT NOT NULL, emoji TEXT, color TEXT, image TEXT DEFAULT '', subs TEXT DEFAULT '[]', status TEXT DEFAULT 'active', position INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category TEXT, price REAL NOT NULL, mrp REAL, stock INTEGER DEFAULT 0, emoji TEXT, image TEXT, images TEXT DEFAULT '[]', colors TEXT DEFAULT '[]', description TEXT, is_new INTEGER DEFAULT 0, popular INTEGER DEFAULT 0, gift INTEGER DEFAULT 0, status TEXT DEFAULT 'active', bg TEXT, rating TEXT DEFAULT '4.5', reviews INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, date TEXT NOT NULL, status TEXT DEFAULT 'Processing', payment TEXT, total REAL, discount REAL DEFAULT 0, customer TEXT DEFAULT '{}', items TEXT DEFAULT '[]', tracking TEXT DEFAULT '{}')`,
  `CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY, product_id INTEGER, name TEXT, rating INTEGER, text TEXT, date TEXT, status TEXT DEFAULT 'pending')`,
  `CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT, body TEXT, emoji TEXT, image TEXT, status TEXT DEFAULT 'published', date TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '', password_hash TEXT NOT NULL, status TEXT DEFAULT 'active', created TEXT)`,
  `CREATE TABLE IF NOT EXISTS addresses (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, pincode TEXT NOT NULL, is_default INTEGER DEFAULT 0, created TEXT, updated TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_addresses_customer ON addresses(customer_id)`,
  `CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '', password_hash TEXT NOT NULL, role TEXT DEFAULT 'sub', perms TEXT DEFAULT '[]', status TEXT DEFAULT 'active', created TEXT)`,
]
export const PERMS = ['orders', 'products', 'categories', 'reviews', 'blog', 'subscribers', 'coupons', 'refunds', 'settings']

const parseJsonArr = (v) => {
  if (Array.isArray(v)) return v
  try {
    const parsed = JSON.parse(v || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// product options such as Size or Material: [{ name:'Size', values:['S','M','L'] }]
export function cleanOptions(list) {
  const out = []
  for (const o of Array.isArray(list) ? list : []) {
    const name = String(o?.name ?? '').replace(/[,:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24)
    const raw = Array.isArray(o?.values) ? o.values : String(o?.values ?? '').split(',')
    const values = [...new Set(raw.map((v) => String(v).replace(/,/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean))].slice(0, 30)
    if (name && values.length && !out.some((x) => x.name.toLowerCase() === name.toLowerCase())) out.push({ name, values })
    if (out.length >= 6) break
  }
  return out
}
const insProduct = (p) => {
  const images = Array.isArray(p.images) ? p.images.filter(Boolean) : []
  const primaryImage = p.image || images[0] || ''
  const colors = Array.isArray(p.colors)
    ? p.colors
        .filter((x) => x && (typeof x === 'string' || x.hex || x.name))
        .map((x) =>
          typeof x === 'string'
            ? { name: x, hex: x }
            : { name: String(x.name || x.hex).trim(), hex: String(x.hex || '#ee2761').trim() }
        )
    : []
  const options = cleanOptions(p.options)
  return {
    sql: `INSERT OR REPLACE INTO products (id,handle,name,category,price,mrp,stock,emoji,image,images,colors,description,is_new,popular,gift,status,bg,rating,reviews,options,featured,fresh,bestseller,video,restock,created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [p.id, p.handle, p.name, p.category, p.price, p.mrp ?? p.price, p.stock ?? 0, p.emoji ?? '', primaryImage, JSON.stringify(images), JSON.stringify(colors), p.description ?? '', p.isNew ? 1 : 0, p.popular ? 1 : 0, p.gift ? 1 : 0, p.status ?? 'active', p.bg ?? '#ffd6e8', String(p.rating ?? '4.5'), p.reviews ?? 0, JSON.stringify(options), (p.featured ?? (p.popular || p.isNew)) ? 1 : 0, (p.fresh ?? p.isNew) ? 1 : 0, p.bestseller ? 1 : 0, String(p.video || '').trim().slice(0, 500), /^\d{4}-\d{2}-\d{2}$/.test(String(p.restock || '')) ? String(p.restock) : '', p.created || ''],
  }
}
const insCategory = (c, i = 0) => ({
  sql: `INSERT OR REPLACE INTO categories (slug,name,emoji,color,image,subs,status,position,description) VALUES (?,?,?,?,?,?,?,?,?)`,
  args: [c.slug, c.name, c.emoji ?? '', c.color ?? '#ffd6e8', c.image ?? '', JSON.stringify(c.subs ?? []), c.status ?? 'active', c.position ?? i, String(c.description ?? '').trim().slice(0, 300)],
})
const insReview = (r) => ({
  sql: `INSERT OR REPLACE INTO reviews (id,product_id,name,rating,text,date,status) VALUES (?,?,?,?,?,?,?)`,
  args: [Number(r.id), Number(r.productId), String(r.name || '').trim().slice(0, 80), Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))), String(r.text || '').trim().slice(0, 1500), r.date || new Date().toISOString(), ['pending', 'approved', 'rejected'].includes(r.status) ? r.status : 'pending'],
})
export { insProduct, insCategory, insReview }

const MIGRATIONS = [
  `ALTER TABLE categories ADD COLUMN image TEXT DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN images TEXT DEFAULT '[]'`,
  `ALTER TABLE products ADD COLUMN colors TEXT DEFAULT '[]'`,
  `ALTER TABLE reviews ADD COLUMN order_id TEXT DEFAULT ''`,
  `ALTER TABLE customers ADD COLUMN photo TEXT DEFAULT ''`,
  `ALTER TABLE admins ADD COLUMN photo TEXT DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN options TEXT DEFAULT '[]'`,
  `ALTER TABLE orders ADD COLUMN idem_key TEXT`,
  `ALTER TABLE customers ADD COLUMN verified INTEGER DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS coupons (code TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'percent', value REAL NOT NULL, min_order REAL DEFAULT 0, max_discount REAL DEFAULT 0, usage_limit INTEGER DEFAULT 0, used INTEGER DEFAULT 0, expires TEXT DEFAULT '', active INTEGER DEFAULT 1, created TEXT)`,
  `ALTER TABLE orders ADD COLUMN pay_status TEXT`,
  `ALTER TABLE orders ADD COLUMN coupon TEXT`,
  `CREATE TABLE IF NOT EXISTS free_gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, image TEXT DEFAULT '', active INTEGER DEFAULT 1, created TEXT)`,
  `ALTER TABLE orders ADD COLUMN rzp_order_id TEXT`,
  `ALTER TABLE orders ADD COLUMN rzp_payment_id TEXT`,
  `CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, order_id TEXT, rzp_order_id TEXT, rzp_payment_id TEXT, amount REAL, currency TEXT DEFAULT 'INR', status TEXT DEFAULT 'created', method TEXT DEFAULT '', error TEXT DEFAULT '', created TEXT, paid_at TEXT)`,
  `ALTER TABLE transactions ADD COLUMN refunded REAL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS refunds (id TEXT PRIMARY KEY, tx_id TEXT, order_id TEXT, rzp_payment_id TEXT, amount REAL, status TEXT, reason TEXT DEFAULT '', by_admin TEXT DEFAULT '', created TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_created ON transactions(created DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_order ON transactions(order_id)`,
  `ALTER TABLE products ADD COLUMN featured INTEGER DEFAULT 0`,
  `ALTER TABLE products ADD COLUMN fresh INTEGER DEFAULT 0`,
  `ALTER TABLE products ADD COLUMN restock TEXT DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN bestseller INTEGER DEFAULT 0`,
  `ALTER TABLE products ADD COLUMN video TEXT DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN description TEXT DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN created TEXT DEFAULT ''`, // when the product was added; '' for products older than this column
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idem ON orders(idem_key) WHERE idem_key IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_cust_id ON orders(json_extract(customer,'$.customerId'))`,
  `CREATE INDEX IF NOT EXISTS idx_orders_cust_email ON orders(lower(json_extract(customer,'$.email')))`,
  `CREATE INDEX IF NOT EXISTS idx_products_status_cat ON products(status, category)`,
  `CREATE INDEX IF NOT EXISTS idx_products_status_price ON products(status, price)`,
  `CREATE INDEX IF NOT EXISTS idx_products_name ON products(name COLLATE NOCASE)`,
  `CREATE INDEX IF NOT EXISTS idx_products_status_id ON products(status, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_products_cat_price ON products(status, category, price, id)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, status)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_order ON reviews(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_posts_status_date ON posts(status, date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_rate_reset ON rate_limits(reset)`,
  // lookups added for speed: payment webhooks / verification, stale-payment expiry, admin lists, storefront reviews + categories
  `CREATE INDEX IF NOT EXISTS idx_orders_rzp ON orders(rzp_order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status_pay ON orders(status, pay_status, date)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions(status)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_payment ON transactions(rzp_payment_id)`,
  `CREATE INDEX IF NOT EXISTS idx_refunds_tx ON refunds(tx_id)`,
  `CREATE INDEX IF NOT EXISTS idx_refunds_created ON refunds(created DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_status_date ON reviews(status, date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_categories_status_pos ON categories(status, position)`,
  `CREATE INDEX IF NOT EXISTS idx_addresses_cust_def ON addresses(customer_id, is_default DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_coupons_created ON coupons(created DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_subscribers_date ON subscribers(date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_customers_created ON customers(created DESC)`,
]

export function ensure() {
  if (!g.__pintersteyReady) g.__pintersteyReady = (async () => {
    let c = db()
    // Every cold start used to replay ~60 CREATE/ALTER statements against Turso (dozens of round trips, 1-2 s). Once they have all run, a version
    // row is stored; a start that finds the same version does ONE tiny read and skips the lot. Adding a table/column/index changes the version.
    const SCHEMA_V = `v${SCHEMA.length}.${MIGRATIONS.length}`
    try { if ((await c.execute("SELECT value FROM settings WHERE key='schema_v'")).rows[0]?.value === SCHEMA_V) return } catch { /* fresh database: no settings table yet */ }
    try {
      await c.batch(SCHEMA, 'write')
    } catch (e) {
      if (process.env.TURSO_DATABASE_URL) {
        console.warn('[AI Studio] Turso connection failed — falling back to in-memory libSQL database:', e.message)
        g.__pintersteyDb = createClient({ url: ':memory:' })
        c = g.__pintersteyDb
        await c.batch(SCHEMA, 'write')
      } else {
        throw e
      }
    }
    for (const sql of MIGRATIONS) {
      try {
        await c.execute(sql)
        // first run of the new home-page flags: keep today's home page the same (Featured = popular or new, Fresh Drops = new)
        if (sql.includes('ADD COLUMN featured')) await c.execute('UPDATE products SET featured = CASE WHEN popular=1 OR is_new=1 THEN 1 ELSE 0 END')
        if (sql.includes('ADD COLUMN fresh')) await c.execute('UPDATE products SET fresh = is_new')
      } catch { /* column already exists */ }
    }
    const [cats, set] = await Promise.all([c.execute('SELECT COUNT(*) n FROM categories'), c.execute('SELECT COUNT(*) n FROM settings')])
    const stmts = []
    if (!Number(cats.rows[0].n)) {
      defaultCategories.forEach((x, i) => stmts.push(insCategory(x, i)))
      defaultProducts.forEach((p) => stmts.push(insProduct(p)))
      seedReviews.forEach((r) => stmts.push(insReview(r)))
    }
    // the one code the storefront always had (10% off) becomes a normal, editable coupon the first time
    if (!(await c.execute("SELECT 1 FROM settings WHERE key='coupons_seeded'")).rows.length) {
      stmts.push({ sql: "INSERT OR IGNORE INTO coupons (code,type,value,created) VALUES ('CUTE10','percent',10,?)", args: [new Date().toISOString()] })
      stmts.push({ sql: "INSERT OR IGNORE INTO settings (key,value) VALUES ('coupons_seeded','1')", args: [] })
    }
    const flag = await c.execute("SELECT 1 FROM settings WHERE key='posts_seeded'")
    if (!flag.rows.length) {
      const have = await c.execute('SELECT COUNT(*) n FROM posts')
      if (!Number(have.rows[0].n)) seedPosts.forEach(([id, slug, title, emoji, date, body]) => stmts.push(insPost({ id, slug, title, excerpt: body.split('\n')[0].slice(0, 160), body, emoji, date })))
      stmts.push({ sql: "INSERT OR IGNORE INTO settings (key,value) VALUES ('posts_seeded','1')", args: [] })
    }
    if (!Number(set.rows[0].n)) stmts.push({ sql: 'INSERT INTO settings (key,value) VALUES (?,?)', args: ['site', JSON.stringify(defaultSettings)] })
    stmts.push({ sql: "INSERT OR REPLACE INTO settings (key,value) VALUES ('schema_v',?)", args: [SCHEMA_V] })
    if (stmts.length) await c.batch(stmts, 'write')
  })().catch((e) => { g.__pintersteyReady = null; throw e })
  return g.__pintersteyReady
}

// ---- row mappers
export const mapProduct = (r) => {
  const images = parseJsonArr(r.images).filter(Boolean)
  const image = r.image || images[0] || ''
  return {
    id: Number(r.id),
    handle: r.handle,
    name: r.name,
    category: r.category,
    price: Number(r.price),
    mrp: Number(r.mrp ?? r.price),
    stock: Number(r.stock),
    emoji: r.emoji,
    image,
    images: images.length ? images : (image ? [image] : []),
    colors: parseJsonArr(r.colors),
    options: parseJsonArr(r.options),
    description: r.description,
    isNew: !!r.is_new,
    popular: !!r.popular,
    gift: !!r.gift,
    featured: !!r.featured,
    fresh: !!r.fresh,
    restock: r.restock || '', // YYYY-MM-DD the item is expected back in stock (shown on sold-out items)
    bestseller: !!r.bestseller,
    video: r.video || '',
    created: r.created || '',
    status: r.status,
    bg: r.bg,
    rating: r.rating,
    reviews: Number(r.reviews),
  }
}
export const mapCategory = (r) => ({ slug: r.slug, name: r.name, emoji: r.emoji, color: r.color, image: r.image || '', subs: parseJsonArr(r.subs), status: r.status, description: r.description || '' })
export const mapOrder = (r) => ({ id: r.id, date: r.date, status: r.status, payment: r.payment, total: Number(r.total), discount: Number(r.discount || 0), customer: JSON.parse(r.customer || '{}'), items: JSON.parse(r.items || '[]'), tracking: JSON.parse(r.tracking || '{}'),
  // older online orders (before real payments) have no pay_status: they count as paid
  payStatus: r.pay_status || (r.payment === 'cod' ? 'cod' : 'paid'), rzpPaymentId: r.rzp_payment_id || '' })
export const mapReview = (r) => ({ id: Number(r.id), productId: Number(r.product_id), name: r.name, rating: Number(r.rating), text: r.text, date: r.date, status: r.status })
export const mapAdmin = (r) => ({ id: Number(r.id), name: r.name, email: r.email, phone: r.phone, role: r.role, perms: parseJsonArr(r.perms), status: r.status, created: r.created, photo: r.photo || '' })

export const mapPost = (r) => ({ id: Number(r.id), slug: r.slug, title: r.title, excerpt: r.excerpt || '', body: r.body || '', emoji: r.emoji || '', image: r.image || '', status: r.status || 'published', date: r.date })
export const insPost = (p) => ({
  sql: 'INSERT OR REPLACE INTO posts (id,slug,title,excerpt,body,emoji,image,status,date) VALUES (?,?,?,?,?,?,?,?,?)',
  args: [p.id, p.slug, p.title, p.excerpt || '', p.body || '', p.emoji || '', p.image || '', p.status === 'draft' ? 'draft' : 'published', p.date],
})
const seedPosts = [
  [1, 'cute-desk-setup', '5 ways to make your desk irresistibly cute', '🪴', '2026-12-02', 'A cute desk makes work feel like play. Start with a pastel organizer, add a mini lamp, and finish with a plushie guard.\n\nKeep your most-used pens in a fun holder and rotate your desk accessories with the seasons.'],
  [2, 'gift-guide-under-499', 'Gift guide: thoughtful presents under ₹499', '🎁', '2026-11-20', 'You don’t need to spend a lot to make someone smile. Think scrunchie trios, mochi squishies and bow charms.\n\nBundle two or three items together to reach ₹1,000 and get free shipping.'],
  [3, 'journaling-for-beginners', 'Journaling for beginners: what you actually need', '📓', '2026-11-05', 'All you need is a diary, a gel pen and a handful of stickers. Start with three lines a day.\n\nDecorate only when it feels fun — there are no rules.'],
]
export const mapCustomer = (r) => ({ id: Number(r.id), name: r.name, email: r.email, phone: r.phone || '', status: r.status, created: r.created })
