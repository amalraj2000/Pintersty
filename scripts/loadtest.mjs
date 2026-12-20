// Staged load test. Default: starts scripts/bench-server.mjs (in-memory DB, synthetic data) and tests that.
// Staging:  BASE_URL=https://your-staging-site.example CONFIRM_STAGING=yes node scripts/loadtest.mjs
// It refuses to target a URL unless you confirm it is NOT production.
import { spawn } from 'node:child_process'
const stages = (process.env.STAGES || '10,25,50,100').split(',').map(Number)
const secs = Number(process.env.SECONDS || 8)
let base = process.env.BASE_URL, child
if (base && process.env.CONFIRM_STAGING !== 'yes') { console.error('Refusing to load-test a remote URL without CONFIRM_STAGING=yes (never aim this at production).'); process.exit(2) }
if (!base) {
  child = spawn(process.execPath, ['scripts/bench-server.mjs'], { env: { ...process.env, PORT: '4010' }, stdio: ['ignore', 'pipe', 'inherit'] })
  await new Promise((r) => child.stdout.on('data', (d) => String(d).includes('READY') && r()))
  base = 'http://127.0.0.1:4010'
}
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0
const SCENARIOS = {
  'catalog (all products)': () => '/api/catalog',
  'product list page (paged)': (i) => `/api/products?page=${1 + (i % 20)}&limit=24`,
  'search + category + sort': (i) => `/api/products?q=${['plush', 'pen', 'lamp', 'mug'][i % 4]}&sort=price-asc&limit=24`,
  'product photo': (i) => `/api/media/p/${100001 + (i % 2000)}/i`,
}
async function run(name, path, vus) {
  const lat = []; let ok = 0, bad = 0, limited = 0, bytes = 0; const stop = Date.now() + secs * 1000
  const worker = async (v) => {
    let i = v * 7919
    while (Date.now() < stop) {
      const t = performance.now()
      try {
        const r = await fetch(base + path(i++), { headers: { 'x-real-ip': `198.51.100.${(v % 250) + 1}`, 'x-vercel-forwarded-for': `198.51.${v % 200}.${(v * 13) % 250 + 1}` } })
        const buf = await r.arrayBuffer(); bytes += buf.byteLength
        r.status === 429 ? limited++ : r.ok ? ok++ : bad++
      } catch { bad++ }
      lat.push(performance.now() - t)
    }
  }
  await Promise.all(Array.from({ length: vus }, (_, v) => worker(v)))
  lat.sort((a, b) => a - b)
  return { name, vus, rps: +((ok + bad + limited) / secs).toFixed(1), p50: +pct(lat, .5).toFixed(0), p95: +pct(lat, .95).toFixed(0), p99: +pct(lat, .99).toFixed(0), err: bad, limited, kbPerReq: +(bytes / Math.max(1, ok + bad + limited) / 1024).toFixed(1) }
}
const rows = []
for (const [name, path] of Object.entries(SCENARIOS)) for (const vus of stages) { const r = await run(name, path, vus); rows.push(r); console.log(`${name.padEnd(28)} vus=${String(vus).padEnd(4)} rps=${String(r.rps).padEnd(8)} p50=${r.p50}ms p95=${r.p95}ms p99=${r.p99}ms errors=${r.err} 429=${r.limited} size=${r.kbPerReq}KB`) }
// abusive single client: one IP hammering search must be throttled, not served forever
let blocked = 0, served = 0
for (let i = 0; i < 300; i++) { const r = await fetch(base + '/api/products?q=plush', { headers: { 'x-real-ip': '192.0.2.99' } }); r.status === 429 ? blocked++ : served++ }
console.log(`single abusive client: ${served} served, ${blocked} blocked with 429`)
child?.kill()
