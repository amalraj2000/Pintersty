import { api } from '../api.js'

// The free-gift choices for checkout, fetched ahead of time (as soon as the cart has something in it) and remembered, so the picker is there the moment checkout opens.
const KEY = 'pt_free_gifts_v1'
let cache = null
let inflight = null
try { cache = JSON.parse(localStorage.getItem(KEY) || 'null') } catch { cache = null }

// the catalog response already carries the gift list: use it, so checkout never needs a request of its own
export function setGifts(list) {
  if (!Array.isArray(list)) return
  cache = list
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* quota */ }
}
export const peekGifts = () => (Array.isArray(cache) ? cache : [])
export function prefetchGifts() {
  if (inflight) return inflight
  inflight = api('/api/free-gifts').then((r) => {
    cache = Array.isArray(r.gifts) ? r.gifts : []
    try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* quota */ }
    // start downloading the photos too, so they are in the browser cache before the picker opens
    cache.forEach((g) => { if (g.image) { const im = new Image(); im.decoding = 'async'; im.src = g.image } })
    return cache
  }).catch(() => peekGifts()).finally(() => { inflight = null })
  return inflight
}
