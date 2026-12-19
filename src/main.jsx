import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { StoreProvider } from './context/Store.jsx'
import { api } from './api.js'
import { setCatalog, setSettings } from './data/products.js'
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
        apply(d)
      })
      .catch((e) => {
        console.warn('Using ' + (hadCache ? 'cached' : 'built-in sample') + ' catalog:', e.message)
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <BrowserRouter>
      <StoreProvider>
        <App catalogVersion={catalogVersion} ready={ready} />
      </StoreProvider>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<Root />)
