// Local benchmark server: the real API handler on a PRIVATE in-memory database seeded with synthetic products.
// Never connects to Turso (credentials are removed before anything is imported).
delete process.env.TURSO_DATABASE_URL; delete process.env.TURSO_AUTH_TOKEN; delete process.env.TURSO_URL
process.env.SESSION_SECRET = 'bench-secret'
import http from 'node:http'
import crypto from 'node:crypto'
const { default: handler } = await import('../server/handler.js')
const { db, ensure, insProduct } = await import('../server/db.js')
await ensure()
const N = Number(process.env.PRODUCTS || 2000), PHOTO_KB = Number(process.env.PHOTO_KB || 6)
const cats = (await db().execute('SELECT slug FROM categories')).rows.map((r) => r.slug)
const photo = 'data:image/jpeg;base64,' + crypto.randomBytes(PHOTO_KB * 750).toString('base64') // ~PHOTO_KB of base64
const stmts = []
for (let i = 1; i <= N; i++) stmts.push(insProduct({ id: 100000 + i, handle: `bench-${i}`, name: `Bench Product ${i} ${['plush', 'pen', 'lamp', 'mug'][i % 4]}`, category: cats[i % cats.length], price: 50 + (i % 900), mrp: 100 + (i % 900), stock: 100, status: 'active', description: 'Synthetic product used for load testing. '.repeat(4), image: photo + i, images: [photo + i], colors: [], popular: i % 7 === 0 }))
// one "hot" product with only 50 units: the peak test makes hundreds of buyers fight over it (must never oversell)
stmts.push(insProduct({ id: 999001, handle: 'bench-hot', name: 'Bench Hot Drop', category: cats[0], price: 199, mrp: 299, stock: 50, status: 'active', description: 'limited', image: photo, images: [photo], colors: [] }))
for (let i = 0; i < stmts.length; i += 100) await db().batch(stmts.slice(i, i + 100), 'write')
const server = http.createServer((req, res) => handler(req, res))
server.keepAliveTimeout = 65000; server.listen(Number(process.env.PORT || 4010), '127.0.0.1', 4096, () => console.log('READY', N, 'products'))
