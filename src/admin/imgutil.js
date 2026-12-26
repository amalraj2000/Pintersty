// Shared image compressor for admin uploads: keeps images visually lossless to the eye while keeping them small.
// - never upscales; only shrinks images larger than `max` px (long edge), using high-quality resampling
// - encodes WebP at quality .86 (JPEG fallback): visually identical to the original at shop sizes, but about half the bytes of .92. Transparency is preserved
// - if the original file is already smaller than the re-encoded result (and not oversized), the original is kept untouched
// - if a result is still bigger than `cap` bytes, quality steps down gradually (never below .74)
const read = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('Could not read the image file.')); r.onload = () => res(r.result); r.readAsDataURL(file) })
const decode = (src) => new Promise((res, rej) => { const im = new Image(); im.onerror = () => rej(new Error('Could not decode the image file.')); im.onload = () => res(im); im.src = src })
const bytes = (dataUrl) => Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75)

// every format an admin might pick: JPG/JPEG/JFIF, PNG, WebP, AVIF, GIF, BMP, ICO, SVG, TIFF and iPhone HEIC/HEIF
export const IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.jfif,.pjpeg,.pjp,.png,.apng,.webp,.avif,.gif,.bmp,.ico,.svg,.tif,.tiff,.heic,.heif'
const EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', pjpeg: 'image/jpeg', pjp: 'image/jpeg', png: 'image/png', apng: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff', heic: 'image/heic', heif: 'image/heif' }
const kindOf = (file) => {
  const t = (file.type || '').toLowerCase()
  const ext = (file.name || '').split('.').pop().toLowerCase()
  if (t && t !== 'application/octet-stream' && t.startsWith('image/')) return t === 'image/jpg' ? 'image/jpeg' : t
  return EXT[ext] || ''
}
// formats the browser cannot draw itself are converted to a PNG blob first (libraries load only when needed)
async function toDrawable(file, kind) {
  if (kind === 'image/heic' || kind === 'image/heif') {
    const { default: heic2any } = await import('heic2any')
    const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.95 })
    return read(Array.isArray(out) ? out[0] : out)
  }
  if (kind === 'image/tiff') {
    const UTIF = (await import('utif')).default || (await import('utif'))
    const buf = await file.arrayBuffer()
    const ifd = UTIF.decode(buf)[0]
    if (!ifd) throw new Error('Could not read that TIFF image.')
    UTIF.decodeImage(buf, ifd)
    const c = document.createElement('canvas'); c.width = ifd.width; c.height = ifd.height
    const g = c.getContext('2d'); const d = g.createImageData(ifd.width, ifd.height); d.data.set(UTIF.toRGBA8(ifd)); g.putImageData(d, 0, 0)
    return c.toDataURL('image/png')
  }
  return read(file)
}

export async function compressImage(file, { max = 1200, quality = 0.86, cap = 200 * 1024 } = {}) {
  const kind = kindOf(file)
  if (!kind) throw new Error('Please choose an image file (JPG, PNG, WebP, AVIF, GIF, BMP, SVG, TIFF or HEIC).')
  if (kind === 'image/gif') { const g = await read(file); if (bytes(g) > 1.5e6) throw new Error('That GIF is too large. Please use a smaller one.'); return g }
  let src
  try { src = await toDrawable(file, kind) } catch (e) { throw new Error(e.message?.startsWith('Could not') ? e.message : 'Could not convert that image. Try saving it as JPG or PNG.') }
  const im = await decode(src)
  if (!im.width || !im.height) { im.width = im.width || 1024; im.height = im.height || 1024 } // SVG without a size
  const long = Math.max(im.width, im.height)
  const s = Math.min(1, max / long)
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s))
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  g.drawImage(im, 0, 0, c.width, c.height)
  let q = quality, out = c.toDataURL('image/webp', q), type = 'webp'
  if (!out.startsWith('data:image/webp')) { type = 'jpeg'; out = c.toDataURL('image/jpeg', q) }
  while (bytes(out) > cap && q > 0.74) { q = Math.round((q - 0.03) * 100) / 100; out = c.toDataURL('image/' + type, q) }
  // already small and not oversized: keep the untouched original (no generation loss at all)
  if (s === 1 && /^image\/(webp|jpeg|png)$/.test(kind) && bytes(src) <= bytes(out) && bytes(src) < 150 * 1024) return src
  return out
}
