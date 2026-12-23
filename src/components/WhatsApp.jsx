import { useLocation } from 'react-router-dom'
import { settings, products, BRAND } from '../data/products.js'

export default function WhatsApp() {
  const raw = (settings.whatsapp || '').replace(/\D/g, '')
  const num = raw.length === 10 ? '91' + raw : raw // assume India when the country code is missing
  const { pathname } = useLocation()
  // pre-filled message; on a product page it names that product
  const p = pathname.startsWith('/products/') ? products.find((x) => x.handle === decodeURIComponent(pathname.split('/')[2] || '')) : null
  const store = settings.storeName || BRAND?.name || 'Pinterstey'
  const text = p
    ? `Hi ${store}! 👋 I'd like to know more about "${p.name}" (${location.origin}/products/${p.handle}).`
    : `Hi ${store}! 👋 I'd like some help with my order / a product.`
  return (
    <a className="wa" href={`https://wa.me/${num}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
      <svg viewBox="0 0 32 32" width="30" height="30" fill="#fff"><path d="M16 3a13 13 0 0 0-11 19.8L3 29l6.4-2A13 13 0 1 0 16 3Zm0 23.6c-2 0-3.9-.6-5.5-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.3-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.2.2 2.2 3.4 5.4 4.7 2 .8 2.8.9 3.8.7.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z" /></svg>
    </a>
  )
}
