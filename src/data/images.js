// Drop real photos in src/assets/{products,categories,banners}. Files are matched by name:
//   products/<product-handle>.jpg|png|webp   categories/<category-slug>.jpg   banners/hero.jpg
// Anything without a photo falls back to the emoji tile.
const load = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.split('/').pop().replace(/\.[^.]+$/, ''), v]))
const P = load(import.meta.glob('../assets/products/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))
const C = load(import.meta.glob('../assets/categories/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))
const B = load(import.meta.glob('../assets/banners/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))
export const productImg = (p) => P[p.handle]
export const categoryImg = (slug) => C[slug]
export const bannerImg = (name) => B[name]
