// Turns a pasted video link into something we can play on the product photo.
// Supports YouTube (watch, youtu.be, shorts), Vimeo, Instagram reels/posts and direct .mp4/.webm/.mov files.
export function parseVideo(url) {
  const u = String(url || '').trim()
  if (!/^https:\/\//i.test(u) || u.length > 500) return null
  let x
  try { x = new URL(u) } catch { return null }
  const host = x.hostname.replace(/^www\.|^m\./, '')
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be' ? x.pathname.slice(1).split('/')[0] : x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/) || [])[1]
    if (!/^[\w-]{6,20}$/.test(id || '')) return null
    return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&enablejsapi=1`, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, crop: true, tile: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&enablejsapi=1` }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = (x.pathname.match(/(\d{5,})/) || [])[1]
    return id ? { kind: 'embed', src: `https://player.vimeo.com/video/${id}?autoplay=1&loop=1&title=0&byline=0&portrait=0&controls=0`, poster: '', tile: `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&loop=1&background=1` } : null
  }
  if (host === 'instagram.com') {
    const m = x.pathname.match(/^\/(reels?|p|tv)\/([\w-]+)/)
    return m ? { kind: 'embed', src: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed`, poster: '', tall: true } : null
  }
  if (/\.(mp4|webm|mov|m4v)$/i.test(x.pathname)) return { kind: 'file', src: u, poster: '' }
  return null
}
