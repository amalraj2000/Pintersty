import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { StoreProvider } from './context/Store.jsx'
import { api } from './api.js'
import { setCatalog, setSettings } from './data/products.js'
import { setApproved } from './data/reviews.js'
import './styles.css'

document.documentElement.dataset.theme = 'berry'

function Root() {
  const [catalogVersion, setCatalogVersion] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    api('/api/catalog', { timeout: 6000 })
      .then((d) => {
        if (!active) return
        setCatalog({ categories: d.categories, products: d.products })
        setSettings(d.settings)
        setApproved(d.reviews)
        setCatalogVersion((v) => v + 1)
        setReady(true)
      })
      .catch((e) => {
        console.warn('Using built-in sample catalog:', e.message)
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
