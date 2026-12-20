// Test harness: runs the real API handler on a local HTTP server with a private in-memory database.
// Nothing here ever touches the production Turso database (Turso variables are removed before import).
delete process.env.TURSO_DATABASE_URL; delete process.env.TURSO_AUTH_TOKEN; delete process.env.TURSO_URL
process.env.SESSION_SECRET = 'test-secret-not-for-production'
import http from 'node:http'

const { default: handler } = await import('../server/handler.js')
const { db, ensure, insProduct } = await import('../server/db.js')

export async function startServer() {
  await ensure()
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  return { base, db: db(), insProduct, close: () => new Promise((r) => server.close(r)) }
}

export const call = (base) => async (method, path, { body, token, headers = {}, raw } = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(body !== undefined || raw ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) })
  let json = null; try { json = await r.json() } catch { /* not json */ }
  return { status: r.status, json, headers: r.headers }
}
