import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Blog posts come from the admin "Blog" module. One shared fetch, re-used by the list and the post page.
let cache = null
let inflight = null
const load = () => (inflight ||= api('/api/posts').then((r) => (cache = r.posts || [])).catch(() => (cache = [])).finally(() => { inflight = null }))

export function usePosts() {
  const [posts, setPosts] = useState(cache)
  useEffect(() => {
    let live = true
    load().then((p) => live && setPosts(p))
    return () => { live = false }
  }, [])
  return posts // null while loading
}

export const postDate = (d) => {
  const t = new Date(d)
  return isNaN(t) ? d : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
