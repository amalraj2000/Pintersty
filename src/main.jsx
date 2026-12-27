// import { setGifts } from './data/freeGifts.js'
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { StoreProvider } from './context/Store.jsx'
import { api } from './api.js'
import { setCatalog, setSettings, markCatalogFresh } from './data/products.js'
import { setApproved } from './data/reviews.js'
import './css/base.css'
import './css/layout.css'
import './css/cards.css'
import './css/home.css'
import './css/shop.css'
import './css/account.css'
import './css/cart.css'
import './css/static.css'

document.documentElement.dataset.theme = 'berry'
const CACHE_KEY = 'pt_catalog_v1'

function Root() {
  const [catalogVersion, setCatalogVersion] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    const apply = (d) => {
      setCatalog({ categories: d.categories, products: d.products })
      setSettings(d.settings)
      setApproved(d.reviews)
      // setGifts(d.freeGifts)
      setCatalogVersion((v) => v + 1)
      setReady(true)
    }
    // stale-while-revalidate: paint instantly from the last catalog, refresh in the background
    let hadCache = false
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
      if (c?.products?.length) { apply(c); hadCache = true }
    } catch { /* ignore bad cache */ }
    (window.__cat || Promise.resolve(null)).then((d) => d || api('/api/catalog', { timeout: 8000 }))
      .then((d) => {
        if (!active) return
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)) } catch { /* quota */ }
        markCatalogFresh()
        apply(d)
      })
      .catch((e) => {
        markCatalogFresh()
        console.warn('Using ' + (hadCache ? 'cached' : 'built-in sample') + ' catalog:', e.message)
        if (active) setReady(true)
      })
    // pick up products/categories the admin added meanwhile: refresh when the tab is shown again (at most every 20s)
    let last = Date.now()
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 20000) return
      last = Date.now()
      api('/api/catalog', { timeout: 8000 }).then((d) => {
        if (!active) return
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)) } catch { /* quota */ }
        apply(d)
      }).catch(() => {})
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <BrowserRouter>
      <StoreProvider catalogVersion={catalogVersion}>
        <App catalogVersion={catalogVersion} ready={ready} />
      </StoreProvider>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<Root />)

// phones: no pinch / double-tap zoom anywhere (iOS Safari ignores the viewport flags, so block its gesture events too)
;['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }))
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault() }, { passive: false })
