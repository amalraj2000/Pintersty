// Local API server on the REAL Turso database (credentials from .env). Used by scripts/peak-test.mjs with TARGET=turso.
process.loadEnvFile(new URL('../.env', import.meta.url).pathname)
import http from 'node:http'
const { default: handler } = await import('../server/handler.js')
const { ensure } = await import('../server/db.js')
await ensure()
const server = http.createServer((req, res) => handler(req, res)); server.keepAliveTimeout = 65000
server.listen(Number(process.env.PORT || 4020), '127.0.0.1', 4096, () => console.log('READY turso'))
