// Shared image compressor for admin uploads: keeps images visually lossless to the eye while keeping them small.
// - never upscales; only shrinks images larger than `max` px (long edge), using high-quality resampling
// - encodes WebP at quality .92 (JPEG fallback), transparency is preserved
// - if the original file is already smaller than the re-encoded result (and not oversized), the original is kept untouched
// - if a result is still bigger than `cap` bytes, quality steps down gradually (never below .8)
const read = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('Could not read the image file.')); r.onload = () => res(r.result); r.readAsDataURL(file) })
const decode = (src) => new Promise((res, rej) => { const im = new Image(); im.onerror = () => rej(new Error('Could not decode the image file.')); im.onload = () => res(im); im.src = src })
const bytes = (dataUrl) => Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75)

export async function compressImage(file, { max = 1200, quality = 0.92, cap = 380 * 1024 } = {}) {
  if (!file.type?.startsWith('image/')) throw new Error('Please choose an image file (JPG, PNG, WebP).')
  if (file.type === 'image/gif') { const g = await read(file); if (bytes(g) > 1.5e6) throw new Error('That GIF is too large. Please use a smaller one.'); return g }
  const src = await read(file)
  const im = await decode(src)
  const long = Math.max(im.width, im.height)
  const s = Math.min(1, max / long)
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s))
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  g.drawImage(im, 0, 0, c.width, c.height)
  let q = quality, out = c.toDataURL('image/webp', q), type = 'webp'
  if (!out.startsWith('data:image/webp')) { type = 'jpeg'; out = c.toDataURL('image/jpeg', q) }
  while (bytes(out) > cap && q > 0.8) { q = Math.round((q - 0.04) * 100) / 100; out = c.toDataURL('image/' + type, q) }
  // already small and not oversized: keep the untouched original (no generation loss at all)
  if (s === 1 && /^image\/(webp|jpeg|png)$/.test(file.type) && bytes(src) <= bytes(out) && bytes(src) < 500 * 1024) return src
  return out
}
