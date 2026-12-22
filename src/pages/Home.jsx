import { Hero, BannerToo, BannerCool } from '../components/Banners.jsx'
import { CatCircles, ProductSection, TrustStrip, Budget, Reviews } from '../components/Sections.jsx'
import { products } from '../data/products.js'
import WatchShop from '../components/WatchShop.jsx'

// Landing page, built from the supplied mockup:
// hero banner -> category circles -> featured products -> trust chips -> promos / fresh drops / budget / reviews
export default function Home() {
  const featured = products.filter((p) => p.featured)
  return (
    <>
      <Hero />
      <CatCircles />
      <ProductSection title="Featured Products" to="/collections/featured" list={featured} panel />
      <TrustStrip />
      <BannerToo />
      <ProductSection title="Fresh Drops" to="/collections/new-arrivals" icon="sparkles" list={products.filter((p) => p.fresh)} count={5} />
      <BannerCool />
      <Budget />
      <WatchShop products={products} />
      <Reviews />
    </>
  )
}
