// Moves existing product + category photos from the database to Cloudflare R2.
//   node scripts/migrate-images-to-r2.mjs            -> dry run (nothing is changed, shows what would move)
//   node scripts/migrate-images-to-r2.mjs --apply    -> uploads, then replaces each photo by its public URL
// Safe to re-run. A photo is only replaced after its upload succeeded; failed ones stay in the database untouched.
import { createClient } from '@libsql/client'
import { putImage, r2Enabled } from '../server/r2.js'
try { process.loadEnvFile(new URL('../.env', import.meta.url).pathname) } catch {}
const apply = process.argv.includes('--apply')
if (!r2Enabled()) { console.error('R2 is not configured: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and R2_PUBLIC_URL first.'); process.exit(1) }
const c = createClient({ url: process.env.TURSO_DATABASE_URL || process.env.TURSO_URL, authToken: process.env.TURSO_AUTH_TOKEN })
const isData = (v) => typeof v === 'string' && v.startsWith('data:')
let moved = 0, failed = 0, bytes = 0
async function move(v, folder) {
  if (!isData(v)) return v
  bytes += v.length
  if (!apply) { moved++; return v }
  try { const u = await putImage(v, folder); moved++; return u } catch (e) { failed++; console.error(' failed:', e.message); return v }
}
const prods = (await c.execute('SELECT id,image,images FROM products')).rows
for (const r of prods) {
  let imgs = []; try { imgs = JSON.parse(r.images || '[]') } catch {}
  if (!isData(r.image) && !imgs.some(isData)) continue
  const image = await move(r.image, `products/${r.id}`)
  const images = []; for (const v of imgs) images.push(await move(v, `products/${r.id}`))
  if (apply) await c.execute({ sql: 'UPDATE products SET image=?, images=? WHERE id=?', args: [image, JSON.stringify(images), r.id] })
}
const cats = (await c.execute('SELECT slug,image FROM categories')).rows
for (const r of cats) { if (!isData(r.image)) continue; const image = await move(r.image, `categories/${r.slug}`); if (apply) await c.execute({ sql: 'UPDATE categories SET image=? WHERE slug=?', args: [image, r.slug] }) }
console.log(`${apply ? 'Moved' : 'Would move'} ${moved} photo(s) (~${(bytes * 0.75 / 1048576).toFixed(1)} MB), failed ${failed}.${apply ? ' Redeploy or wait ~1 minute for the catalog cache to refresh.' : ' Run again with --apply to do it.'}`)
