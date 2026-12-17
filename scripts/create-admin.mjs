// Usage: npm run create-admin -- email password [name]
// Creates the super admin, or resets its email/password, directly in the Turso `admins` table.
import { readFileSync, existsSync } from 'node:fs'
if (existsSync('.env')) for (const l of readFileSync('.env', 'utf8').split('\n')) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1) }
const { db, ensure, hashPassword, PERMS } = await import('../server/db.js')
const [email, password, name = 'Super Admin'] = process.argv.slice(2)
if (!email || !password || password.length < 6) { console.error('Usage: npm run create-admin -- email password [name]  (password 6+ chars)'); process.exit(1) }
await ensure()
const c = db()
const sup = await c.execute("SELECT id FROM admins WHERE role='super' LIMIT 1")
if (sup.rows[0]) await c.execute({ sql: 'UPDATE admins SET email=?, password_hash=?, name=? WHERE id=?', args: [email.toLowerCase(), hashPassword(password), name, sup.rows[0].id] })
else await c.execute({ sql: "INSERT INTO admins (id,name,email,phone,password_hash,role,perms,status,created) VALUES (1,?,?,'',?,'super',?,'active',?)", args: [name, email.toLowerCase(), hashPassword(password), JSON.stringify(PERMS), new Date().toISOString()] })
console.log('Super admin saved in Turso:', email.toLowerCase())
process.exit(0)
