// Links that come from admin settings are only trusted when they are http(s), mailto/tel, or a page on this site.
export const safeHref = (v, fallback = '#') => {
  const s = String(v || '').trim()
  if (!s) return fallback
  if (/[\u0000-\u001f\u007f\s"'<>\\`]/.test(s)) return fallback
  return /^(https?:\/\/|mailto:|tel:)/i.test(s) || /^\/(?!\/)/.test(s) ? s : fallback
}
