import { Hero, BannerToo, BannerCool } from '../components/Banners.jsx'
import { CatCircles, ProductSection, TrustStrip, Budget, Reviews } from '../components/Sections.jsx'
import { products } from '../data/products.js'

// Landing page, built from the supplied mockup:
// hero banner -> category circles -> featured products -> trust chips -> promos / fresh drops / budget / reviews
export default function Home() {
  const featured = products.filter((p) => p.popular || p.isNew)
  return (
    <>
      <Hero />
      <CatCircles />
      <ProductSection title="Featured Products" to="/collections/popular" list={featured} panel />
      <TrustStrip />
      <BannerToo to="/collections/gift-picks" />
      <ProductSection title="Fresh Drops" to="/collections/new-arrivals" icon="sparkles" list={products.filter((p) => p.isNew)} count={5} />
      <BannerCool to="/collections/home-room-decor" />
      <Budget />
      <Reviews />
    </>
  )
}
