import crypto from 'node:crypto'
import { db, ensure, checkPassword, hashPassword, insProduct, insCategory, mapProduct, mapCategory, mapOrder, mapReview, mapAdmin, mapCustomer, PERMS } from './db.js'
import { defaultSettings } from '../src/data/seed.js'

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const secret = () => process.env.SESSION_SECRET || process.env.TURSO_AUTH_TOKEN || 'dev-secret'
const sign = (payload) => { const body = b64(payload); return `${body}.${crypto.createHmac('sha256', secret()).update(body).digest('base64url')}` }
function verify(token) {
  const [body, sig] = String(token || '').split('.')
  if (!body || !sig) return null
  const good = crypto.createHmac('sha256', secret()).update(body).digest('base64url')
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null } catch { return null }
}

const send = (res, code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)) }
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code } }
const fail = (code, msg) => { throw new HttpError(code, msg) }

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string' && req.body) try { return JSON.parse(req.body) } catch { return {} }
  const chunks = []
  for await (const c of req) chunks.push(c)
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}') } catch { return {} }
}

const getSettings = async () => { const r = await db().execute("SELECT value FROM settings WHERE key='site'"); return { ...defaultSettings, ...(r.rows[0] ? JSON.parse(r.rows[0].value) : {}) } }

async function requireAdmin(req, perm) {
  const p = verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''))
  if (!p || p.cid) fail(401, 'Please log in again.')
  const r = await db().execute({ sql: 'SELECT * FROM admins WHERE id=?', args: [p.id] })
  const a = r.rows[0] && mapAdmin(r.rows[0])
  if (!a || a.status !== 'active') fail(401, 'This account is not active.')
  if (perm === 'super' ? a.role !== 'super' : perm && a.role !== 'super' && !a.perms.includes(perm)) fail(403, 'You do not have permission for this.')
  return a
}

async function requireCustomer(req) {
  const p = verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''))
  if (!p || !p.cid) fail(401, 'Please log in again.')
  const r = await db().execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [p.cid] })
  const u = r.rows[0] && mapCustomer(r.rows[0])
  if (!u || u.status !== 'active') fail(401, 'This account is not active.')
  return u
}
const customerToken = (id) => sign({ cid: Number(id), exp: Date.now() + 30 * 864e5 })
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const orderId = () => 'PT' + String(Math.floor(1e6 + Math.random() * 9e6))
const publicOrder = (o) => ({ id: o.id, date: o.date, status: o.status, payment: o.payment, total: o.total, discount: o.discount, items: o.items, tracking: o.tracking })

export default async function handler(req, res) {
  try {
    await ensure()
    const url = new URL(req.url, 'http://x')
    const seg = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
    const m = req.method
    const body = m === 'GET' || m === 'DELETE' ? {} : await readBody(req)
    const c = db()
    const key = seg.join('/')

    // ---------- public
    if (m === 'GET' && key === 'health') return send(res, 200, { ok: true })
    if (m === 'GET' && key === 'catalog') {
      const [cats, prods, revs, settings] = await Promise.all([c.execute("SELECT * FROM categories WHERE status='active' ORDER BY position"), c.execute("SELECT * FROM products WHERE status='active'"), c.execute("SELECT * FROM reviews WHERE status='approved' ORDER BY date DESC"), getSettings()])
      return send(res, 200, { categories: cats.rows.map(mapCategory), products: prods.rows.map(mapProduct), reviews: revs.rows.map(mapReview), settings })
    }
    if (m === 'POST' && key === 'reviews') {
      const { productId, name, rating, text } = body
      if (!productId || !name || !text) fail(400, 'Name and review text are required.')
      await c.execute({ sql: 'INSERT INTO reviews (id,product_id,name,rating,text,date,status) VALUES (?,?,?,?,?,?,?)', args: [Date.now(), Number(productId), String(name).slice(0, 60), Math.min(5, Math.max(1, Number(rating) || 5)), String(text).slice(0, 1000), new Date().toISOString(), 'pending'] })
      return send(res, 201, { ok: true })
    }
    if (m === 'POST' && key === 'orders') {
      const { items = [], payment = 'online', code = '' } = body
      let customer = body.customer || {}
      if (/^Bearer\s+\S/i.test(req.headers.authorization || '')) { try { customer = { ...customer, customerId: (await requireCustomer(req)).id } } catch { /* guest order */ } }
      if (!items.length) fail(400, 'Your cart is empty.')
      const settings = await getSettings()
      if (payment === 'cod' && !settings.codEnabled) fail(400, 'Cash on delivery is not available.')
      const ids = items.map((i) => Number(i.id))
      const pr = await c.execute({ sql: `SELECT * FROM products WHERE status='active' AND id IN (${ids.map(() => '?').join(',')})`, args: ids })
      const byId = Object.fromEntries(pr.rows.map((r) => [Number(r.id), mapProduct(r)]))
      const lines = items.map((i) => ({ p: byId[Number(i.id)], qty: Math.max(1, Math.floor(Number(i.qty) || 1)) }))
      if (lines.some((l) => !l.p)) fail(400, 'Some items are no longer available.')
      const short = lines.find((l) => l.p.stock < l.qty)
      if (short) fail(400, `Only ${short.p.stock} left of ${short.p.name}.`)
      const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0)
      const discount = String(code).toUpperCase() === 'CUTE10' ? Math.round(subtotal * 0.1) : 0
      const ship = subtotal >= Number(settings.freeShip) ? 0 : Number(settings.shipFee)
      const order = { id: orderId(), date: new Date().toISOString(), status: 'Processing', payment, total: subtotal - discount + ship, discount, customer, items: lines.map((l) => ({ id: l.p.id, name: l.p.name, qty: l.qty, price: l.p.price })), tracking: {} }
      await c.batch([
        { sql: 'INSERT INTO orders (id,date,status,payment,total,discount,customer,items,tracking) VALUES (?,?,?,?,?,?,?,?,?)', args: [order.id, order.date, order.status, order.payment, order.total, order.discount, JSON.stringify(customer), JSON.stringify(order.items), '{}'] },
        ...lines.map((l) => ({ sql: 'UPDATE products SET stock = MAX(0, stock - ?) WHERE id=?', args: [l.qty, l.p.id] })),
      ], 'write')
      return send(res, 201, publicOrder(order))
    }
    if (m === 'GET' && key === 'orders/track') {
      const r = await c.execute({ sql: 'SELECT * FROM orders WHERE id=?', args: [String(url.searchParams.get('id') || '').replace('#', '').toUpperCase()] })
      return r.rows[0] ? send(res, 200, publicOrder(mapOrder(r.rows[0]))) : send(res, 404, { error: 'Order not found' })
    }
    if (m === 'POST' && key === 'orders/lookup') {
      const ids = (body.ids || []).slice(0, 50).map(String)
      if (!ids.length) return send(res, 200, { orders: [] })
      const r = await c.execute({ sql: `SELECT * FROM orders WHERE id IN (${ids.map(() => '?').join(',')})`, args: ids })
      return send(res, 200, { orders: r.rows.map((x) => publicOrder(mapOrder(x))) })
    }

    // ---------- customer accounts
    if (m === 'POST' && key === 'customer/signup') {
      const name = String(body.name || '').trim().slice(0, 80), email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '')
      if (!name) fail(400, 'Please enter your name.')
      if (!EMAIL_RE.test(email)) fail(400, 'Please enter a valid email address.')
      if (password.length < 6) fail(400, 'Password needs 6+ characters.')
      const id = Date.now()
      try { await c.execute({ sql: 'INSERT INTO customers (id,name,email,phone,password_hash,status,created) VALUES (?,?,?,?,?,?,?)', args: [id, name, email, String(body.phone || '').slice(0, 20), hashPassword(password), 'active', new Date().toISOString()] }) } catch (e) { if (/UNIQUE|constraint/i.test(String(e?.message))) fail(409, 'An account with this email already exists. Please log in.'); throw e }
      const row = (await c.execute({ sql: 'SELECT * FROM customers WHERE id=?', args: [id] })).rows[0]
      return send(res, 201, { token: customerToken(id), customer: mapCustomer(row) })
    }
    if (m === 'POST' && key === 'customer/login') {
      const r = await c.execute({ sql: 'SELECT * FROM customers WHERE email=?', args: [String(body.email || '').trim().toLowerCase()] })
      const row = r.rows[0]
      if (!row || !checkPassword(String(body.password || ''), row.password_hash)) fail(401, 'Wrong email or password.')
      if (row.status !== 'active') fail(403, 'This account is disabled. Please contact support.')
      return send(res, 200, { token: customerToken(row.id), customer: mapCustomer(row) })
    }
    if (m === 'GET' && key === 'customer/me') return send(res, 200, { customer: await requireCustomer(req) })
    if (m === 'GET' && key === 'customer/orders') {
      const me = await requireCustomer(req)
      const r = await c.execute({ sql: "SELECT * FROM orders WHERE json_extract(customer,'$.customerId')=? OR lower(json_extract(customer,'$.email'))=? ORDER BY date DESC LIMIT 100", args: [me.id, me.email] })
      return send(res, 200, { orders: r.rows.map((x) => ({ ...publicOrder(mapOrder(x)), customer: mapOrder(x).customer })) })
    }

    // ---------- admin auth
    if (m === 'POST' && key === 'admin/login') {
      const r = await c.execute({ sql: 'SELECT * FROM admins WHERE email=?', args: [String(body.email || '').trim().toLowerCase()] })
      const row = r.rows[0]
      if (!row || !checkPassword(String(body.password || ''), row.password_hash)) fail(401, 'Wrong email or password.')
      if (row.status !== 'active') fail(403, 'This account is disabled. Ask the super admin.')
      return send(res, 200, { token: sign({ id: Number(row.id), exp: Date.now() + 7 * 864e5 }), admin: mapAdmin(row) })
    }

    // ---------- admin (token required)
    if (seg[0] === 'admin') {
      const me = await requireAdmin(req)
      const can = (p) => me.role === 'super' || me.perms.includes(p)
      const need = async (p) => { if (!can(p)) fail(403, 'You do not have permission for this.') }

      if (m === 'GET' && key === 'admin/data') {
        const [prods, cats, ords, revs, adms, settings, custs] = await Promise.all([c.execute('SELECT * FROM products ORDER BY id'), c.execute('SELECT * FROM categories ORDER BY position'), c.execute('SELECT * FROM orders ORDER BY date DESC'), c.execute('SELECT * FROM reviews ORDER BY date DESC'), me.role === 'super' ? c.execute('SELECT * FROM admins ORDER BY id') : { rows: [] }, getSettings(), can('orders') ? c.execute('SELECT * FROM customers ORDER BY id DESC') : { rows: [] }])
        return send(res, 200, { me, customers: custs.rows.map(mapCustomer), products: prods.rows.map(mapProduct), categories: cats.rows.map(mapCategory), orders: can('orders') ? ords.rows.map(mapOrder) : [], reviews: can('reviews') ? revs.rows.map(mapReview) : [], admins: adms.rows.map(mapAdmin), settings })
      }
      if (m === 'PUT' && seg[1] === 'products' && seg[2]) {
        await need('products')
        const p = { ...body, id: Number(seg[2]) }
        if (!p.name || !(Number(p.price) > 0)) fail(400, 'Name and a valid price are required.')
        await c.execute(insProduct(p)); return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'products' && seg[2]) { await need('products'); await c.execute({ sql: 'DELETE FROM products WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'PUT' && seg[1] === 'categories' && seg[2]) {
        await need('categories')
        const old = await c.execute({ sql: 'SELECT position FROM categories WHERE slug=?', args: [seg[2]] })
        const cnt = await c.execute('SELECT COUNT(*) n FROM categories')
        await c.execute(insCategory({ ...body, slug: seg[2], position: old.rows[0] ? Number(old.rows[0].position) : Number(cnt.rows[0].n) })); return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'categories' && seg[2]) { await need('categories'); await c.execute({ sql: 'DELETE FROM categories WHERE slug=?', args: [seg[2]] }); return send(res, 200, { ok: true }) }
      if (m === 'PATCH' && seg[1] === 'orders' && seg[2]) {
        await need('orders')
        const sets = [], args = []
        if (body.status) { sets.push('status=?'); args.push(String(body.status)) }
        if (body.tracking) { sets.push('tracking=?'); args.push(JSON.stringify(body.tracking)) }
        if (sets.length) await c.execute({ sql: `UPDATE orders SET ${sets.join(',')} WHERE id=?`, args: [...args, seg[2]] })
        return send(res, 200, { ok: true })
      }
      if (m === 'DELETE' && seg[1] === 'orders' && seg[2]) { await need('orders'); await c.execute({ sql: 'DELETE FROM orders WHERE id=?', args: [seg[2]] }); return send(res, 200, { ok: true }) }
      if (m === 'POST' && key === 'admin/orders/import') {
        await need('orders')
        await c.batch((body.orders || []).map((o) => ({ sql: 'INSERT OR REPLACE INTO orders (id,date,status,payment,total,discount,customer,items,tracking) VALUES (?,?,?,?,?,?,?,?,?)', args: [o.id, o.date, o.status, o.payment, o.total, o.discount || 0, JSON.stringify(o.customer || {}), JSON.stringify(o.items || []), JSON.stringify(o.tracking || {})] })), 'write')
        return send(res, 200, { ok: true })
      }
      if (m === 'PUT' && seg[1] === 'reviews' && seg[2]) { await need('reviews'); await c.execute({ sql: 'UPDATE reviews SET status=? WHERE id=?', args: [String(body.status), Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'DELETE' && seg[1] === 'reviews' && seg[2]) { await need('reviews'); await c.execute({ sql: 'DELETE FROM reviews WHERE id=?', args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      if (m === 'PUT' && key === 'admin/settings') { await need('settings'); await c.execute({ sql: "INSERT OR REPLACE INTO settings (key,value) VALUES ('site',?)", args: [JSON.stringify({ ...defaultSettings, ...body })] }); return send(res, 200, { ok: true }) }

      if (m === 'PATCH' && key === 'admin/profile') {
        if (!body.name || !body.email) fail(400, 'Name and email are required.')
        try { await c.execute({ sql: 'UPDATE admins SET name=?, email=?, phone=? WHERE id=?', args: [String(body.name), String(body.email).toLowerCase(), String(body.phone || ''), me.id] }) } catch { fail(400, 'That email is already used.') }
        return send(res, 200, { ok: true })
      }
      if (m === 'POST' && key === 'admin/password') {
        const r = await c.execute({ sql: 'SELECT password_hash FROM admins WHERE id=?', args: [me.id] })
        if (!checkPassword(String(body.current || ''), r.rows[0].password_hash)) fail(400, 'Current password is wrong.')
        if (String(body.next || '').length < 6) fail(400, 'New password needs 6+ characters.')
        await c.execute({ sql: 'UPDATE admins SET password_hash=? WHERE id=?', args: [hashPassword(body.next), me.id] }); return send(res, 200, { ok: true })
      }

      // admins management (super only)
      if (seg[1] === 'admins') {
        await requireAdmin(req, 'super')
        if (m === 'POST' && !seg[2]) {
          if (!body.name || !body.email || String(body.password || '').length < 6) fail(400, 'Name, email and a 6+ character password are required.')
          try { await c.execute({ sql: "INSERT INTO admins (id,name,email,phone,password_hash,role,perms,status,created) VALUES (?,?,?,?,?,'sub',?,?,?)", args: [Date.now(), body.name, String(body.email).toLowerCase(), body.phone || '', hashPassword(body.password), JSON.stringify((body.perms || []).filter((p) => PERMS.includes(p))), body.status || 'active', new Date().toISOString()] }) } catch { fail(400, 'That email is already an admin.') }
          return send(res, 201, { ok: true })
        }
        if (m === 'PATCH' && seg[2]) {
          const id = Number(seg[2]); const t = await c.execute({ sql: 'SELECT role FROM admins WHERE id=?', args: [id] })
          if (!t.rows[0]) fail(404, 'Admin not found.'); if (t.rows[0].role === 'super') fail(400, 'The super admin cannot be changed here.')
          const sets = [], args = []
          for (const [k, col, f] of [['name', 'name', String], ['email', 'email', (v) => String(v).toLowerCase()], ['phone', 'phone', String], ['status', 'status', String], ['perms', 'perms', (v) => JSON.stringify(v.filter((p) => PERMS.includes(p)))]]) if (body[k] !== undefined) { sets.push(`${col}=?`); args.push(f(body[k])) }
          if (body.password) { sets.push('password_hash=?'); args.push(hashPassword(String(body.password))) }
          if (sets.length) try { await c.execute({ sql: `UPDATE admins SET ${sets.join(',')} WHERE id=?`, args: [...args, id] }) } catch { fail(400, 'That email is already used.') }
          return send(res, 200, { ok: true })
        }
        if (m === 'DELETE' && seg[2]) { await c.execute({ sql: "DELETE FROM admins WHERE id=? AND role!='super'", args: [Number(seg[2])] }); return send(res, 200, { ok: true }) }
      }
    }
    return send(res, 404, { error: 'Not found' })
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.code, { error: e.message })
    console.error(e)
    return send(res, 500, { error: 'Server error. Check the database connection.' })
  }
}
