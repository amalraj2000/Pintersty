import test from 'node:test'
import assert from 'node:assert/strict'
import { signV4, offload, r2Enabled } from '../server/r2.js'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const setEnv = () => Object.assign(process.env, { R2_ACCOUNT_ID: 'acc', R2_ACCESS_KEY_ID: 'ak', R2_SECRET_ACCESS_KEY: 'sk', R2_BUCKET: 'bk', R2_PUBLIC_URL: 'https://img.example.com/' })
const clearEnv = () => { for (const k of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL']) delete process.env[k] }

test('SigV4 matches the published AWS test vector', () => {
  const r = signV4({ method: 'GET', path: '/', headers: { host: 'example.amazonaws.com', 'x-amz-date': '20150830T123600Z' }, payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', accessKey: 'AKIDEXAMPLE', secretKey: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY', region: 'us-east-1', service: 'service', amzDate: '20150830T123600Z' })
  assert.equal(r.signature, '5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31')
})

test('without R2 settings nothing changes (photos stay in the database)', async () => {
  clearEnv(); assert.equal(r2Enabled(), false)
  assert.equal(await offload(PNG, 'products/1'), PNG)
})

test('with R2 on, a photo is uploaded and replaced by its public URL; URLs and failures are left alone', async () => {
  setEnv(); const real = globalThis.fetch; const calls = []
  try {
    globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200 } }
    const [a, b] = await offload([PNG, 'https://x.test/y.jpg'], 'products/7')
    assert.match(a, /^https:\/\/img\.example\.com\/products\/7\/[0-9a-f]{24}\.png$/)
    assert.equal(b, 'https://x.test/y.jpg')
    assert.equal(calls.length, 1)
    assert.match(calls[0].url, /^https:\/\/acc\.r2\.cloudflarestorage\.com\/bk\/products\/7\//)
    assert.equal(calls[0].init.method, 'PUT')
    assert.match(calls[0].init.headers.authorization, /^AWS4-HMAC-SHA256 Credential=ak\/\d{8}\/auto\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/)
    assert.match(calls[0].init.headers['cache-control'], /immutable/)
    // same photo -> same file name (content hash)
    assert.equal(await offload(PNG, 'products/7'), a)
    // upload failure -> the original photo is kept
    globalThis.fetch = async () => ({ ok: false, status: 500 })
    assert.equal(await offload(PNG, 'products/7'), PNG)
  } finally { globalThis.fetch = real; clearEnv() }
})
