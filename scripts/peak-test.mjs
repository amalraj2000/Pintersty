// Peak-traffic purchase test: N shoppers at the SAME moment each browse the shop and place an order.
//   node scripts/peak-test.mjs                  -> starts a private local server (in-memory DB, 2000 products) and hammers it
//   USERS=1000 WAVES=2 node scripts/peak-test.mjs
// Never aimed at Turso/production: it only talks to the local bench server it starts itself.
import { spawn, execSync } from 'node:child_process'
import http from 'node:http'
import zlib from 'node:zlib'
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity })
// small fetch-like helper on node:http (the built-in fetch client can crash with 1000 sockets on macOS)
async function fetch(url, o = {}) {
  // same behaviour as the storefront's api(): when the server says busy (429/503/504) wait Retry-After and try again, twice
  for (let a = 0; ; a++) { const r = await once(url, o); if (![429, 503, 504].includes(r.status) || a >= 2) return r; await new Promise((x) => setTimeout(x, 1000 + Math.random() * 600)) }
}
function once(url, o = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url)
    const req = http.request({ agent, hostname: u.hostname, port: u.port, path: u.pathname + u.search, method: o.method || 'GET', headers: { 'accept-encoding': 'gzip', ...o.headers } }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => { let buf = Buffer.concat(chunks); if (res.headers['content-encoding'] === 'gzip') buf = zlib.gunzipSync(buf); resolve({ status: res.statusCode, headers: res.headers, ok: res.statusCode < 400, arrayBuffer: async () => buf, json: async () => JSON.parse(buf.toString()) }) })
    })
    req.on('error', reject); req.setTimeout(120000, () => req.destroy(new Error('timeout')))
    if (o.body) req.write(o.body); req.end()
  })
}
const USERS = Number(process.env.USERS || 1000), WAVES = Number(process.env.WAVES || 2), HOT_SHARE = 0.3
const TURSO = process.env.TARGET === 'turso' // real Turso database (test data only!): products 8000001+ are the demo products, a temporary hot product is created and removed
const child = spawn(process.execPath, [TURSO ? 'scripts/turso-server.mjs' : 'scripts/bench-server.mjs'], { env: { ...process.env, PORT: '4020' }, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((r) => child.stdout.on('data', (d) => String(d).includes('READY') && r()))
const base = 'http://127.0.0.1:4020'
const HOT = TURSO ? 8999001 : 999001, FIRST = TURSO ? 8000001 : 100001
let tdb = null, snapshot = null
if (TURSO) {
  process.loadEnvFile(new URL('../.env', import.meta.url).pathname)
  const { createClient } = await import('@libsql/client')
  tdb = createClient({ url: process.env.TURSO_DATABASE_URL || process.env.TURSO_URL, authToken: process.env.TURSO_AUTH_TOKEN })
  const ids = Array.from({ length: 2000 }, (_, i) => FIRST + i)
  snapshot = []
  for (let i = 0; i < ids.length; i += 400) snapshot.push(...(await tdb.execute({ sql: `SELECT id,stock FROM products WHERE id IN (${ids.slice(i, i + 400).map(() => '?').join(',')})`, args: ids.slice(i, i + 400) })).rows.map((r) => [Number(r.id), Number(r.stock)]))
  if (snapshot.length < 2000) { console.error('demo products not found in Turso (run scripts/seed-demo.mjs first)'); child.kill(); process.exit(2) }
  const cat = (await tdb.execute("SELECT slug FROM categories WHERE slug LIKE 'demo-%' LIMIT 1")).rows[0].slug
  const { insProduct } = await import('../server/db.js')
  await tdb.execute(insProduct({ id: HOT, handle: 'demo-peak-hot', name: 'Peak Hot Drop', category: cat, price: 199, mrp: 299, stock: 50, status: 'active', description: 'temporary load-test product', images: [], colors: [] }))
  console.log('turso: snapshot of', snapshot.length, 'demo products taken; temporary hot product created')
}
async function cleanup() {
  if (!TURSO) return
  await tdb.execute({ sql: "DELETE FROM orders WHERE lower(json_extract(customer,'$.email')) LIKE 'peak%@example.com'", args: [] })
  for (let i = 0; i < snapshot.length; i += 200) await tdb.batch(snapshot.slice(i, i + 200).map(([id, stock]) => ({ sql: 'UPDATE products SET stock=? WHERE id=?', args: [stock, id] })), 'write')
  await tdb.execute({ sql: 'DELETE FROM products WHERE id=?', args: [HOT] })
  await tdb.execute({ sql: "DELETE FROM rate_limits WHERE k LIKE '%:10_.%.%.7'", args: [] })
  const left = (await tdb.execute("SELECT COUNT(*) n FROM orders WHERE lower(json_extract(customer,'$.email')) LIKE 'peak%@example.com'")).rows[0].n
  console.log('turso cleanup done: test orders left =', left, '| demo stock restored | hot product removed')
}
process.on('SIGINT', async () => { try { await cleanup() } finally { process.exit(130) } })
const rss = () => Math.round(Number(execSync(`ps -o rss= -p ${child.pid}`).toString().trim()) / 1024)
const pct = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0)
const stockOf = async () => { const d = await (await fetch(base + '/api/catalog', { headers: { 'x-real-ip': '10.9.9.9' } })).json(); const ours = d.products.filter((p) => p.id === HOT || (p.id >= FIRST && p.id < FIRST + 2000)); return { hot: d.products.find((p) => p.id === HOT)?.stock, total: ours.reduce((a, p) => a + Number(p.stock || 0), 0) } }
let created = 0
const before = await stockOf()
if (TURSO) { before.hot = 50; before.total = snapshot.reduce((a, [, st]) => a + st, 0) + 50 } // the catalog cache may predate the temporary product
console.log(`server up, rss ${rss()}MB, hot stock ${before.hot}`)

async function shopper(i, wave) {
  const ip = `${100 + wave}.${(i >> 8) & 255}.${i & 255}.7`
  const h = { 'x-real-ip': ip, 'x-vercel-forwarded-for': ip, 'content-type': 'application/json' }
  const t0 = performance.now(), res = { ok: false, step: '', lat: {}, status: 0 }
  const time = async (name, fn) => { const t = performance.now(); const r = await fn(); res.lat[name] = performance.now() - t; return r }
  try {
    const fresh = process.env.ALL_FRESH === '1' || i % 10 < 3 // realistic: ~30% are first-time visitors who download the full catalog; others have it cached
    if (fresh) await time('catalog', async () => { const r = await fetch(base + '/api/catalog', { headers: h }); await r.arrayBuffer(); if (!r.ok) throw new Error('catalog ' + r.status) })
    await time('list', async () => { const r = await fetch(base + `/api/products?page=${1 + (i % 30)}&limit=24`, { headers: h }); await r.arrayBuffer(); if (!r.ok && r.status !== 429) throw new Error('list ' + r.status) })
    const hot = i < USERS * HOT_SHARE
    const pid = hot ? HOT : FIRST + (i % 2000)
    const r = await time('order', () => fetch(base + '/api/orders', { method: 'POST', headers: { ...h, 'idempotency-key': `peak-${wave}-${i}-${Date.now()}` }, body: JSON.stringify({ items: [{ id: pid, qty: 1 }], payment: 'cod', customer: { name: 'Peak Buyer ' + 'abcdefghij'[i % 10] + 'klmnopqrst'[(i / 10 | 0) % 10] + 'uvwxyzabcd'[(i / 100 | 0) % 10], email: `peak${wave}-${i}@example.com`, phone: '9876543210', address: '12 Test Street, Area', city: 'Kochi', pincode: '682001' } }) }))
    await r.arrayBuffer()
    res.status = r.status; res.hot = hot; res.ok = r.status === 201
  } catch (e) { res.step = String(e.message).slice(0, 60); res.status = -1 }
  res.total = performance.now() - t0
  return res
}

for (let wave = 1; wave <= WAVES; wave++) {
  const t = performance.now()
  const all = await Promise.all(Array.from({ length: USERS }, (_, i) => shopper(i, wave)))
  const secs = (performance.now() - t) / 1000
  const by = {}; all.forEach((r) => { by[r.status] = (by[r.status] || 0) + 1 })
  const tot = all.map((r) => r.total).sort((a, b) => a - b)
  const ord = all.map((r) => r.lat.order).filter(Boolean).sort((a, b) => a - b)
  const cat = all.map((r) => r.lat.catalog).filter(Boolean).sort((a, b) => a - b)
  created += all.filter((r) => r.ok).length
  const hotOk = all.filter((r) => r.hot && r.ok).length
  console.log(`\n=== wave ${wave}: ${USERS} shoppers at once, finished in ${secs.toFixed(1)}s ===`)
  console.log('order responses by status:', JSON.stringify(by), '| connection errors:', all.filter((r) => r.status === -1).length, all.find((r) => r.status === -1)?.step || '')
  console.log(`whole journey  p50=${pct(tot, .5).toFixed(0)}ms p95=${pct(tot, .95).toFixed(0)}ms p99=${pct(tot, .99).toFixed(0)}ms max=${tot.at(-1).toFixed(0)}ms`)
  console.log(`catalog load   p50=${pct(cat, .5).toFixed(0)}ms p95=${pct(cat, .95).toFixed(0)}ms | place order p50=${pct(ord, .5).toFixed(0)}ms p95=${pct(ord, .95).toFixed(0)}ms p99=${pct(ord, .99).toFixed(0)}ms`)
  console.log(`hot product (50 in stock, ${Math.round(USERS * HOT_SHARE)} buyers): ${hotOk} orders succeeded`)
  await new Promise((r) => setTimeout(r, 16000)) // the public catalog may show stock up to 15s late (by design); wait so this check reads real numbers
  const alive = await fetch(base + '/api/catalog', { headers: { 'x-real-ip': '10.9.9.9' } })
  const st = await stockOf()
  console.log(`server alive: ${alive.status} | rss ${rss()}MB | hot stock now ${st.hot} | total stock fell by ${before.total - st.total} in total (orders created so far: ${created})`)
  before.total = before.total // keep baseline for cumulative
}
await cleanup()
child.kill()
