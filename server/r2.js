// Cloudflare R2 (S3-compatible) image storage, no extra dependency. Everything is OFF until the R2_* environment variables are set,
// so the site keeps working exactly as before (photos in the database) until you switch it on.
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL (e.g. https://img.yourdomain.com)
import crypto from 'node:crypto'

const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest()
const sha = (d) => crypto.createHash('sha256').update(d).digest('hex')
const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())

// AWS Signature V4. `headers` are the ones to sign (host + x-amz-* ...), lower-case names.
export function signV4({ method, path, query = '', headers, payloadHash, accessKey, secretKey, region = 'auto', service = 's3', amzDate }) {
  const names = Object.keys(headers).sort()
  const canonHeaders = names.map((n) => `${n}:${String(headers[n]).trim()}\n`).join('')
  const signed = names.join(';')
  const canonPath = path.split('/').map((s) => enc(decodeURIComponent(s))).join('/')
  const canonical = [method, canonPath, query, canonHeaders, signed, payloadHash].join('\n')
  const day = amzDate.slice(0, 8)
  const scope = `${day}/${region}/${service}/aws4_request`
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha(canonical)].join('\n')
  const kDate = hmac('AWS4' + secretKey, day), kReg = hmac(kDate, region), kSvc = hmac(kReg, service), kSign = hmac(kSvc, 'aws4_request')
  const signature = crypto.createHmac('sha256', kSign).update(toSign).digest('hex')
  return { signature, authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signed}, Signature=${signature}` }
}

const cfg = () => {
  const e = process.env
  if (!e.R2_ACCOUNT_ID || !e.R2_ACCESS_KEY_ID || !e.R2_SECRET_ACCESS_KEY || !e.R2_BUCKET || !e.R2_PUBLIC_URL) return null
  return { host: `${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, bucket: e.R2_BUCKET, ak: e.R2_ACCESS_KEY_ID, sk: e.R2_SECRET_ACCESS_KEY, pub: e.R2_PUBLIC_URL.replace(/\/+$/, '') }
}
export const r2Enabled = () => !!cfg()

const DATA = /^data:image\/(png|jpe?g|webp|gif|avif);base64,([A-Za-z0-9+/]+={0,2})$/
const EXT = { png: 'png', jpeg: 'jpg', jpg: 'jpg', webp: 'webp', gif: 'gif', avif: 'avif' }

// Upload one data: URL image; returns its public URL. The file name is the content hash, so a changed photo gets a new URL
// (cache-busting is automatic) and the file can be cached "forever" at Cloudflare's edge.
export async function putImage(dataUrl, folder) {
  const c = cfg(); const m = DATA.exec(String(dataUrl || ''))
  if (!c || !m) return dataUrl
  const body = Buffer.from(m[2], 'base64')
  const key = `${folder}/${sha(body).slice(0, 24)}.${EXT[m[1]]}`
  const path = `/${c.bucket}/${key}`
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const payloadHash = sha(body)
  const type = `image/${m[1] === 'jpg' ? 'jpeg' : m[1]}`
  const headers = { host: c.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate }
  const { authorization } = signV4({ method: 'PUT', path, headers, payloadHash, accessKey: c.ak, secretKey: c.sk, amzDate })
  const r = await fetch(`https://${c.host}${path}`, { method: 'PUT', body, signal: AbortSignal.timeout(20000), headers: { ...headers, authorization, 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' } })
  if (!r.ok) throw new Error(`R2 upload failed (${r.status})`)
  return `${c.pub}/${key}`
}

// Move every data: photo in a list to R2. If an upload fails the original photo is kept, so nothing is ever lost.
export async function offload(values, folder) {
  if (!r2Enabled()) return values
  const one = async (v) => { if (typeof v !== 'string' || !v.startsWith('data:')) return v; try { return await putImage(v, folder) } catch (e) { console.error('r2:', e.message); return v } }
  return Array.isArray(values) ? Promise.all(values.map(one)) : one(values)
}

// Short-lived signed link so the admin's browser can upload ONE video file straight to R2 (Vercel functions cannot take big request bodies).
// The bucket must allow PUT from the site (CORS). Returns { uploadUrl, publicUrl }.
const VIDEO_EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }
export function presignVideoPut(type, folder = 'videos') {
  const c = cfg(); const ext = VIDEO_EXT[type]
  if (!c || !ext) return null
  const key = `${folder}/${crypto.randomBytes(12).toString('hex')}.${ext}`
  const path = `/${c.bucket}/${key}`
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const scope = `${amzDate.slice(0, 8)}/auto/s3/aws4_request`
  const q = { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${c.ak}/${scope}`, 'X-Amz-Date': amzDate, 'X-Amz-Expires': '600', 'X-Amz-SignedHeaders': 'host' }
  const query = Object.keys(q).sort().map((k) => `${enc(k)}=${enc(q[k])}`).join('&')
  const { signature } = signV4({ method: 'PUT', path, query, headers: { host: c.host }, payloadHash: 'UNSIGNED-PAYLOAD', accessKey: c.ak, secretKey: c.sk, amzDate })
  return { uploadUrl: `https://${c.host}${path}?${query}&X-Amz-Signature=${signature}`, publicUrl: `${c.pub}/${key}` }
}
