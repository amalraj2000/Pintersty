import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startServer, call } from './helpers.mjs'

let S, api, adminTok, custTok, cust2Tok, subTok
const CAT = 'drinkware-kitchen'
const order = (extra = {}) => ({ items: [{ id: 9001, qty: 1 }], payment: 'cod', customer: { name: 'Test Buyer', email: 'buyer@example.com', phone: '9876543210', address: '12 Test Street, Area', city: 'Kochi', pincode: '682001' }, ...extra })
const prod = (over = {}) => ({ name: 'Test Product', category: CAT, price: 100, mrp: 120, stock: 5, status: 'active', description: 'x', ...over })

before(async () => {
  S = await startServer(); api = call(S.base)
  const s = await api('POST', '/api/admin/setup', { body: { name: 'Super', email: 'super@example.com', password: 'StrongPass123' } })
  adminTok = s.json.token
  const c1 = await api('POST', '/api/customer/signup', { body: { name: 'Cust One', email: 'one@example.com', password: 'custpass1' } }); custTok = c1.json.token
  const c2 = await api('POST', '/api/customer/signup', { body: { name: 'Cust Two', email: 'two@example.com', password: 'custpass2' } }); cust2Tok = c2.json.token
  const sub = await api('POST', '/api/admin/admins', { token: adminTok, body: { name: 'Sub', email: 'sub@example.com', password: 'SubPass12345', perms: ['reviews'] } })
  const sl = await api('POST', '/api/admin/login', { body: { email: 'sub@example.com', password: 'SubPass12345' } }); subTok = sl.json?.token
  // reset the shared limiter between suites' setup noise
  await S.db.execute('DELETE FROM rate_limits')
  await S.db.execute(S.insProduct({ id: 9001, handle: 'test-item', name: 'Last Unit', category: CAT, price: 50, mrp: 50, stock: 1, status: 'active', description: '', images: [], colors: [] }))
})
after(async () => { await S.close() })

test('health and public catalog respond', async () => {
  assert.equal((await api('GET', '/api/health')).status, 200)
  const c = await api('GET', '/api/catalog'); assert.equal(c.status, 200); assert.ok(c.json.products.length > 0)
})

test('product listing: pagination, bounds and validation', async () => {
  const r = await api('GET', '/api/products?limit=5&page=1'); assert.equal(r.status, 200); assert.ok(r.json.items.length <= 5); assert.ok(r.json.total >= r.json.items.length)
  assert.equal((await api('GET', '/api/products?limit=100000')).json.items.length <= 48, true, 'limit is capped')
  assert.equal((await api('GET', '/api/products?page=9999')).json.items.length, 0)
  assert.equal((await api('GET', '/api/products?sort=password')).status, 400, 'unknown sort rejected')
  assert.equal((await api('GET', "/api/products?category=x'%20OR%201=1--")).status, 400, 'bad category rejected')
  const inj = await api('GET', `/api/products?q=${encodeURIComponent("%' OR 1=1 --")}`); assert.equal(inj.status, 200); assert.equal(inj.json.total, 0, 'search text is treated as data')
  assert.equal((await api('GET', '/api/products?min=abc')).status, 400)
})

test('admin API rejects missing, customer and under-privileged tokens', async () => {
  assert.equal((await api('PUT', '/api/admin/products/1', { body: prod() })).status, 401)
  assert.equal((await api('PUT', '/api/admin/products/1', { token: custTok, body: prod() })).status, 401, 'customer token is not an admin token')
  assert.equal((await api('PUT', '/api/admin/products/9100', { token: subTok, body: prod() })).status, 403, 'sub admin without products permission')
  assert.equal((await api('GET', '/api/admin/data', { token: 'forged.token' })).status, 401)
  assert.equal((await api('GET', '/api/admin/subscribers', { token: subTok })).status, 403)
  assert.equal((await api('PATCH', '/api/admin/orders/PT1', { token: custTok, body: { status: 'Delivered' } })).status, 401)
})

test('product validation: bad input is rejected and changes nothing', async () => {
  const before = (await S.db.execute('SELECT COUNT(*) n FROM products')).rows[0].n
  const bad = [
    ['negative price', { price: -5 }], ['zero price', { price: 0 }], ['text price', { price: 'abc' }], ['huge price', { price: 1e12 }],
    ['negative stock', { stock: -1 }], ['empty name', { name: '   ' }], ['long name', { name: 'x'.repeat(141) }],
    ['unknown category', { category: 'does-not-exist' }], ['no category', { category: '' }], ['bad status', { status: 'deleted' }],
    ['long description', { description: 'x'.repeat(5001) }], ['svg image', { image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
    ['javascript image', { image: 'javascript:alert(1)' }], ['too many photos', { images: Array(13).fill('https://example.com/a.png') }],
  ]
  for (const [label, over] of bad) { const r = await api('PUT', '/api/admin/products/9200', { token: adminTok, body: prod(over) }); assert.equal(r.status, 400, label) }
  assert.equal((await api('PUT', '/api/admin/products/abc', { token: adminTok, body: prod() })).status, 400, 'non-numeric id')
  assert.equal((await S.db.execute('SELECT COUNT(*) n FROM products')).rows[0].n, before, 'nothing was written')
})

test('a duplicate product handle can no longer delete another product', async () => {
  assert.equal((await api('PUT', '/api/admin/products/9300', { token: adminTok, body: prod({ name: 'Alpha', handle: 'same-handle' }) })).status, 200)
  assert.equal((await api('PUT', '/api/admin/products/9301', { token: adminTok, body: prod({ name: 'Beta', handle: 'same-handle' }) })).status, 200)
  const rows = (await S.db.execute('SELECT id, handle FROM products WHERE id IN (9300, 9301) ORDER BY id')).rows
  assert.equal(rows.length, 2, 'both products still exist'); assert.notEqual(rows[0].handle, rows[1].handle)
})

test('category validation', async () => {
  assert.equal((await api('PUT', '/api/admin/categories/Bad Slug!', { token: adminTok, body: { name: 'x' } })).status, 400)
  assert.equal((await api('PUT', '/api/admin/categories/ok-slug', { token: adminTok, body: { name: '' } })).status, 400)
  assert.equal((await api('PUT', '/api/admin/categories/ok-slug', { token: adminTok, body: { name: 'Ok', color: 'red;}' } })).status, 400)
  assert.equal((await api('DELETE', `/api/admin/categories/${CAT}`, { token: adminTok })).status, 409, 'category with products cannot be deleted')
})

test('malformed and oversized bodies', async () => {
  assert.equal((await api('POST', '/api/subscribe', { raw: '{not json' })).status, 400)
  assert.equal((await api('POST', '/api/reviews', { raw: JSON.stringify({ text: 'x'.repeat(400000) }) })).status, 413)
})

test('orders: simultaneous buyers can never oversell limited stock', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  await S.db.execute(S.insProduct({ id: 9003, handle: 'race-item', name: 'Race', category: CAT, price: 20, mrp: 20, stock: 5, status: 'active', description: '', images: [], colors: [] }))
  // Force the worst case: a barrier holds every buyer right after they READ the stock, so all 20 see "5 left"
  // before any of them writes. Only the database-level conditional update can stop the overselling.
  const N = 20; let arrived = 0; let release; const gate = new Promise((r) => { release = r })
  const realExecute = S.db.execute.bind(S.db)
  S.db.execute = async (q) => {
    const out = await realExecute(q)
    if (typeof q === 'object' && /FROM products WHERE status='active' AND id IN/.test(q.sql) && q.args?.includes(9003)) { if (++arrived >= N) release(); await Promise.race([gate, new Promise((r) => setTimeout(r, 1500))]) }
    return out
  }
  let results
  try { results = await Promise.all(Array.from({ length: N }, (_, i) => api('POST', '/api/orders', { headers: { 'x-real-ip': `203.0.113.${i + 1}` }, body: order({ items: [{ id: 9003, qty: 1 }] }) }))) } finally { S.db.execute = realExecute }
  const ok = results.filter((r) => r.status === 201).length
  const rows = Number((await S.db.execute("SELECT COUNT(*) n FROM orders WHERE json_extract(items,'$[0].id')=9003")).rows[0].n)
  const stock = Number((await S.db.execute('SELECT stock FROM products WHERE id=9003')).rows[0].stock)
  assert.equal(arrived >= N, true, `barrier reached by all buyers (${arrived})`)
  assert.equal(ok, 5, `exactly the 5 units in stock were sold (sold ${ok})`)
  assert.equal(rows, 5, 'order rows match units sold'); assert.equal(stock, 0, 'stock ends at exactly 0')
})

test('orders: the same idempotency key creates one order', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  await S.db.execute(S.insProduct({ id: 9002, handle: 'idem-item', name: 'Idem', category: CAT, price: 10, mrp: 10, stock: 10, status: 'active', description: '', images: [], colors: [] }))
  const body = order({ items: [{ id: 9002, qty: 2 }] })
  const a = await api('POST', '/api/orders', { body, headers: { 'idempotency-key': 'abcdefgh12345678' } })
  const b = await api('POST', '/api/orders', { body, headers: { 'idempotency-key': 'abcdefgh12345678' } })
  assert.equal(a.status, 201); assert.equal(b.status, 200); assert.equal(a.json.id, b.json.id)
  assert.equal(Number((await S.db.execute('SELECT stock FROM products WHERE id=9002')).rows[0].stock), 8, 'stock reduced once')
})

test('orders: client cannot choose price, and bad quantities are refused', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  const r = await api('POST', '/api/orders', { body: order({ items: [{ id: 9002, qty: 1, price: 0.01 }], total: 1 }) })
  assert.equal(r.status, 201); assert.equal(r.json.total, 10 + 60, 'server price + shipping')
  assert.equal((await api('POST', '/api/orders', { body: order({ items: [{ id: 9002, qty: -3 }] }) })).status, 400)
  assert.equal((await api('POST', '/api/orders', { body: order({ items: [{ id: 9002, qty: 1000 }] }) })).status, 400)
  assert.equal((await api('POST', '/api/orders', { body: order({ items: [{ id: 99999, qty: 1 }] }) })).status, 400)
})

test('order status cannot move backwards', async () => {
  const o = (await S.db.execute("SELECT id FROM orders LIMIT 1")).rows[0].id
  assert.equal((await api('PATCH', `/api/admin/orders/${o}`, { token: adminTok, body: { status: 'Shipped' } })).status, 200)
  assert.equal((await api('PATCH', `/api/admin/orders/${o}`, { token: adminTok, body: { status: 'Processing' } })).status, 409)
  assert.equal((await api('PATCH', `/api/admin/orders/${o}`, { token: adminTok, body: { status: 'Bogus' } })).status, 400)
  assert.equal((await api('PATCH', `/api/admin/orders/${o}`, { token: adminTok, body: { status: 'Delivered' } })).status, 200)
  assert.equal((await api('PATCH', `/api/admin/orders/${o}`, { token: adminTok, body: { status: 'Cancelled' } })).status, 409)
})

test('customers cannot review other people’s orders or undelivered orders (IDOR)', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  const mine = await api('POST', '/api/orders', { token: custTok, body: order({ items: [{ id: 9002, qty: 1 }], customer: { ...order().customer, email: 'one@example.com' } }) })
  assert.equal(mine.status, 201)
  assert.equal((await api('POST', '/api/customer/reviews', { token: cust2Tok, body: { orderId: mine.json.id, productId: 9002, text: 'x', rating: 5 } })).status, 404, 'someone else’s order')
  assert.equal((await api('POST', '/api/customer/reviews', { token: custTok, body: { orderId: mine.json.id, productId: 9002, text: 'x', rating: 5 } })).status, 400, 'not delivered yet')
  assert.equal((await api('POST', '/api/customer/reviews', {  body: { orderId: mine.json.id, productId: 9002, text: 'x' } })).status, 401)
})

test('customer cannot escalate through profile or photo endpoints', async () => {
  const r = await api('PATCH', '/api/customer/me', { token: custTok, body: { name: 'Cust One', phone: '9876543210', status: 'admin', role: 'super' } })
  assert.equal(r.status, 200); assert.equal(r.json.customer.role, undefined)
  assert.equal((await api('PUT', '/api/customer/photo', { token: custTok, body: { photo: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } })).status, 400)
})

test('rate limiting: shared limiter returns 429 and ignores spoofed X-Forwarded-For', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  const out = []
  for (let i = 0; i < 7; i++) out.push((await api('POST', '/api/reviews', { headers: { 'x-forwarded-for': `10.0.0.${i}` }, body: { productId: 9002, name: 'Spam', text: 'spam ' + i } })).status)
  assert.deepEqual(out.slice(0, 5), [201, 201, 201, 201, 201])
  assert.equal(out[5], 429, 'sixth review in an hour is blocked even though the forged IP changed')
  const r = await api('POST', '/api/reviews', { body: { productId: 9002, name: 'Spam', text: 'x' } })
  assert.equal(r.status, 429); assert.ok(Number(r.headers.get('retry-after')) > 0)
  assert.equal(Number((await S.db.execute('SELECT COUNT(*) n FROM rate_limits')).rows[0].n) > 0, true, 'counters are stored in the shared database')
})

test('login brute force is throttled while a good login still works for others', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  for (let i = 0; i < 8; i++) await api('POST', '/api/customer/login', { body: { email: 'one@example.com', password: 'wrong' + i } })
  assert.equal((await api('POST', '/api/customer/login', { body: { email: 'one@example.com', password: 'custpass1' } })).status, 429)
})

test('admin media check lists products without a usable photo', async () => {
  const r = await api('GET', '/api/admin/media-check', { token: adminTok }); assert.equal(r.status, 200)
  assert.ok(Array.isArray(r.json.issues)); assert.ok(r.json.checked > 0)
})

test('errors never leak internals', async () => {
  const r = await api('GET', '/api/admin/data', { token: 'x.y' }); assert.ok(!/stack|SQLITE|at \w+/.test(JSON.stringify(r.json)))
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
})

test('product options (size, colour): must be chosen, only listed values accepted, saved cleaned', async () => {
  await S.db.execute('DELETE FROM rate_limits')
  const put = await api('PUT', '/api/admin/products/9100', { token: adminTok, body: prod({ id: 9100, handle: 'opt-item', options: [{ name: 'Size', values: ['S', ' M ', 'M', 'L'] }, { name: 'Material', values: 'Cotton, Silk' }] }) })
  assert.equal(put.status, 200)
  const saved = JSON.parse((await S.db.execute('SELECT options FROM products WHERE id=9100')).rows[0].options)
  assert.deepEqual(saved, [{ name: 'Size', values: ['S', 'M', 'L'] }, { name: 'Material', values: ['Cotton', 'Silk'] }])
  let ipn = 0
  const buy = (color) => api('POST', '/api/orders', { body: order({ items: [{ id: 9100, qty: 1, color }] }), headers: { 'x-real-ip': `198.18.7.${++ipn}` } })
  assert.equal((await buy('')).status, 400, 'no choice')
  assert.equal((await buy('Size: M')).status, 400, 'material missing')
  assert.equal((await buy('Size: XXL, Material: Silk')).status, 400, 'value not offered')
  const ok = await buy('Size: M, Material: Silk')
  assert.equal(ok.status, 201)
  assert.equal((await api('PUT', '/api/admin/products/9101', { token: adminTok, body: prod({ id: 9101, handle: 'opt-x', options: Array.from({ length: 7 }, (_, i) => ({ name: 'O' + i, values: ['a'] })) }) })).status, 400, 'too many groups')
})

test('resilience: stale catalog during DB failure, DB timeout answers 504, overload is shed with 503', async () => {
  // 1) warm the catalog, expire it, break the database: shoppers still get the last good catalog
  assert.equal((await api('GET', '/api/catalog')).status, 200)
  globalThis.__ptMem.cat.t = 0
  const realExec = S.db.execute, realBatch = S.db.batch
  S.db.execute = async () => { throw Object.assign(new Error('fetch failed'), { name: 'LibsqlError' }) }
  S.db.batch = async () => { throw Object.assign(new Error('fetch failed'), { name: 'LibsqlError' }) }
  const stale = await api('GET', '/api/catalog', { headers: { 'x-real-ip': '198.18.9.1' } })
  assert.equal(stale.status, 200, 'stale catalog served while the database is down'); assert.ok(stale.json.products?.length)
  // 2) other endpoints answer a clean 503 (not a crash, not a stack trace)
  const down = await api('GET', '/api/orders/track?id=PT1234567', { headers: { 'x-real-ip': '198.18.9.2' } })
  assert.equal(down.status, 503); assert.ok(down.headers.get('retry-after')); assert.doesNotMatch(JSON.stringify(down.json), /Libsql|stack|at /)
  S.db.execute = realExec; S.db.batch = realBatch
  // 3) a database call that hangs is cut off with a 504
  process.env.REQ_TIMEOUT_MS = '300'
  S.db.execute = () => new Promise(() => {})
  const slow = await api('GET', '/api/orders/track?id=PT7654321', { headers: { 'x-real-ip': '198.18.9.3' } })
  assert.equal(slow.status, 504)
  S.db.execute = realExec; delete process.env.REQ_TIMEOUT_MS
  // 4) overload: with a tiny cap, extra requests get 503 + Retry-After while health and catalog keep working
  process.env.MAX_INFLIGHT = '3'
  let release; const gate = new Promise((r) => { release = r })
  S.db.execute = async (...a) => { await gate; return realExec.apply(S.db, a) }
  const flood = Array.from({ length: 12 }, (_, i) => api('GET', `/api/orders/track?id=PT000000${i}`, { headers: { 'x-real-ip': `198.18.10.${i}` } }))
  await new Promise((r) => setTimeout(r, 200))
  assert.equal((await api('GET', '/api/health')).status, 200, 'health is never shed')
  release(); const out = await Promise.all(flood)
  const shed = out.filter((r) => r.status === 503)
  assert.ok(shed.length >= 8 && shed.every((r) => r.headers.get('retry-after')), `shed ${shed.length}`)
  S.db.execute = realExec; delete process.env.MAX_INFLIGHT
  assert.equal((await api('GET', '/api/health')).status, 200, 'recovers after the burst')
})

test('admin cancel + refund rules', async () => {
  const stock = async (id) => Number((await S.db.execute({ sql: 'SELECT stock FROM products WHERE id=?', args: [id] })).rows[0].stock)
  await S.db.execute(S.insProduct({ id: 9101, handle: 'cancel-item', name: 'Cancel Item', category: CAT, price: 80, mrp: 80, stock: 5, status: 'active', description: '', images: [], colors: [] }))
  const place = async (n, ip) => (await api('POST', '/api/orders', { headers: { 'x-real-ip': ip }, body: order({ items: [{ id: 9101, qty: n }] }) })).json.id
  const id = await place(2, '198.51.100.11'); assert.equal(await stock(9101), 3)
  // COD cancel gives stock back once, even if clicked twice
  assert.equal((await api('PATCH', `/api/admin/orders/${id}`, { token: adminTok, body: { status: 'Cancelled' } })).status, 200)
  assert.equal(await stock(9101), 5)
  await api('PATCH', `/api/admin/orders/${id}`, { token: adminTok, body: { status: 'Cancelled' } })
  assert.equal(await stock(9101), 5, 'no double restock')
  assert.equal((await api('PATCH', `/api/admin/orders/${id}`, { token: adminTok, body: { status: 'Processing' } })).status, 409, 'cancelled order cannot be reopened')
  // a shipped order cannot be cancelled at all
  const id2 = await place(1, '198.51.100.12'); assert.equal(await stock(9101), 4)
  await api('PATCH', `/api/admin/orders/${id2}`, { token: adminTok, body: { status: 'Shipped' } })
  assert.equal((await api('PATCH', `/api/admin/orders/${id2}`, { token: adminTok, body: { status: 'Cancelled' } })).status, 409, 'shipped orders cannot be cancelled')
  assert.equal((await api('POST', `/api/admin/orders/${id2}/cancel-refund`, { token: adminTok })).status, 409)
  assert.equal(await stock(9101), 4)
  // only Processing orders can be cancelled: Packed is refused too
  const idp = await place(1, '198.51.100.14'); const before = await stock(9101)
  await api('PATCH', `/api/admin/orders/${idp}`, { token: adminTok, body: { status: 'Packed' } })
  assert.equal((await api('PATCH', `/api/admin/orders/${idp}`, { token: adminTok, body: { status: 'Cancelled' } })).status, 409, 'packed orders cannot be cancelled')
  assert.equal(await stock(9101), before)
  // delivered cannot be cancelled; COD has nothing to refund; sub-admin without rights is refused
  const id3 = await place(1, '198.51.100.13')
  await api('PATCH', `/api/admin/orders/${id3}`, { token: adminTok, body: { status: 'Delivered' } })
  assert.equal((await api('PATCH', `/api/admin/orders/${id3}`, { token: adminTok, body: { status: 'Cancelled' } })).status, 409)
  assert.equal((await api('POST', `/api/admin/orders/${id3}/cancel-refund`, { token: adminTok })).status, 409)
  assert.equal((await api('POST', `/api/admin/orders/${id3}/cancel-refund`, { token: subTok })).status, 403)
  // paid online order: cannot be cancelled by plain status change; bad refund amounts are refused
  await S.db.execute({ sql: "INSERT INTO orders (id,date,status,payment,total,items,pay_status) VALUES ('ON1','2026-01-01','Processing','online',100,'[]','paid')", args: [] })
  await S.db.execute("INSERT INTO transactions (id,order_id,rzp_payment_id,amount,status,refunded) VALUES ('TX1','ON1','pay_x',100,'paid',0)")
  assert.equal((await api('PATCH', '/api/admin/orders/ON1', { token: adminTok, body: { status: 'Cancelled' } })).status, 409)
  for (const amount of [0, -5, 'abc', 101]) assert.equal((await api('POST', '/api/admin/transactions/TX1/refund', { token: adminTok, body: { amount } })).status, 400, `amount ${amount}`)
  assert.equal((await api('POST', '/api/admin/transactions/TX1/refund', { token: subTok, body: { amount: 10 } })).status, 403)
  // Razorpay unreachable/unset: refund fails and the reserved amount is released, order stays active
  const f = await api('POST', '/api/admin/transactions/TX1/refund', { token: adminTok, body: { amount: 40 } }); assert.ok(f.status >= 400)
  const t = (await S.db.execute("SELECT refunded FROM transactions WHERE id='TX1'")).rows[0]; assert.equal(Number(t.refunded), 0)
  assert.equal((await S.db.execute("SELECT status FROM orders WHERE id='ON1'")).rows[0].status, 'Processing')
})

test('gift wrap choice is saved on the order and shown back (only when asked for)', async () => {
  await S.db.execute(S.insProduct({ id: 9101, handle: 'wrap-item', name: 'Wrap Item', category: CAT, price: 80, mrp: 80, stock: 5, status: 'active', description: 'x', emoji: '🎁', image: '', images: [], colors: [], options: [] }))
  const yes = await api('POST', '/api/orders', { headers: { 'x-real-ip': '203.0.113.201' }, body: order({ items: [{ id: 9101, qty: 1 }], giftWrap: true }) })
  assert.equal(yes.status, 201); assert.equal(yes.json.giftWrap, true)
  const no = await api('POST', '/api/orders', { headers: { 'x-real-ip': '203.0.113.202' }, body: order({ items: [{ id: 9101, qty: 1 }] }) })
  assert.equal(no.status, 201); assert.equal(no.json.giftWrap, false)
  const junk = await api('POST', '/api/orders', { headers: { 'x-real-ip': '203.0.113.203' }, body: order({ items: [{ id: 9101, qty: 1 }], giftWrap: 'yes' }) })
  assert.equal(junk.json.giftWrap, false) // only a real true counts
})

test('admin seasons: saves only the season part, one "Always on" at a time, needs the settings permission', async () => {
  const before = (await api('GET', '/api/admin/data', { token: adminTok })).json.settings
  const ok = await api('PUT', '/api/admin/seasons', { token: adminTok, body: { seasons: { xmas: 'on', onam: 'off', vishu: 'auto', bogus: 'on' }, seasonDates: { onam: { from: '08-16', to: '09-20' }, vishu: { from: 'x', to: 'y' } } } })
  assert.equal(ok.status, 200)
  const after = (await api('GET', '/api/admin/data', { token: adminTok })).json.settings
  assert.deepEqual(after.seasons, { xmas: 'on', onam: 'off', vishu: 'auto' }) // unknown names dropped
  assert.deepEqual(after.seasonDates, { onam: { from: '08-16', to: '09-20' } }) // bad dates dropped
  assert.equal(after.freeShip, before.freeShip); assert.deepEqual(after.banners, before.banners) // nothing else touched
  assert.equal((await api('PUT', '/api/admin/seasons', { token: adminTok, body: { seasons: { xmas: 'on', onam: 'on' } } })).status, 400)
  assert.equal((await api('PUT', '/api/admin/seasons', { token: subTok, body: { seasons: {} } })).status, 403)
})

test('product restock date: saved when valid, rejected when not, returned to the shop', async () => {
  const put = (id, extra) => api('PUT', `/api/admin/products/${id}`, { token: adminTok, body: prod({ name: 'Restock Item', stock: 0, ...extra }) })
  assert.equal((await put(9201, { restock: '2031-02-14' })).status, 200)
  assert.equal((await put(9202, { restock: 'soon' })).status, 400)
  const list = (await api('GET', '/api/admin/data', { token: adminTok })).json.products
  assert.equal(list.find((p) => p.id === 9201).restock, '2031-02-14')
  const shop = (await api('GET', '/api/products?limit=48')).json
  const found = (shop.items || shop.products || []).find((p) => p.id === 9201)
  if (found) assert.equal(found.restock, '2031-02-14')
})
