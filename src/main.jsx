import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { StoreProvider } from './context/Store.jsx'
import { api } from './api.js'
import { setCatalog, setSettings, settings } from './data/products.js'
import { setApproved } from './data/reviews.js'
import './styles.css'

// Load the catalog and settings from the database before first paint.
// If the API is unreachable (e.g. no database configured) the built-in sample data is used.
async function boot() {
  try {
    const d = await api('/api/catalog', { timeout: 6000 })
    setCatalog({ categories: d.categories, products: d.products }); setSettings(d.settings); setApproved(d.reviews)
  } catch (e) { console.warn('Using built-in sample catalog:', e.message) }
  document.documentElement.dataset.theme = localStorage.getItem('pt_theme') || settings.defaultTheme || 'berry'
  createRoot(document.getElementById('root')).render(
    <BrowserRouter>
      <StoreProvider>
        <App />
      </StoreProvider>
    </BrowserRouter>
  )
}
boot()
