import { Hero, BannerToo, BannerCool } from '../components/Banners.jsx'
import { CatCircles, ProductSection, TrustStrip, Budget, Reviews } from '../components/Sections.jsx'
import { products } from '../data/products.js'
import WatchShop from '../components/WatchShop.jsx'

// Landing page, built from the supplied mockup:
// hero banner -> category circles -> new arrivals -> trust chips -> promos / budget / reviews
export default function Home() {
  const arrivals = products.filter((p) => p.fresh)
  return (
    <>
      <Hero />
      <CatCircles />
      <ProductSection title="New Arrivals" to="/collections/new-arrivals" icon="sparkles" list={arrivals} panel />
      <TrustStrip />
      <BannerToo />
      <BannerCool />
      <Budget />
      <WatchShop products={products} />
      <Reviews />
    </>
  )
}
