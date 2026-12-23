import { Hero, BannerToo, BannerCool } from '../components/Banners.jsx'
import { CatCircles, ProductSection, TrustStrip, Budget, Reviews } from '../components/Sections.jsx'
import { products } from '../data/products.js'
import RecentShowcase from '../components/RecentShowcase.jsx'
import WatchShop from '../components/WatchShop.jsx'

// Landing page, built from the supplied mockup:
// hero banner -> category circles -> new arrivals -> trust chips -> promos / budget / reviews
export default function Home() {
  const arrivals = products.filter((p) => p.fresh)
  return (
    <>
      <Hero />
      <CatCircles />
      <RecentShowcase />
      <ProductSection title="New Arrivals" to="/collections/new-arrivals" icon="sparkles" list={arrivals} panel />
      <TrustStrip />
      <BannerToo />
      <Budget />
      <BannerCool />
      <WatchShop products={products} />
      <Reviews />
    </>
  )
}
