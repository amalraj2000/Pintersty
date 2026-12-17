import { Hero, BannerToo, BannerBite, BannerCool } from '../components/Banners.jsx'
import { CatStrip, FeaturedProducts, FeatureStrip, Explore, ProductRow, WayToCute, ClientSays, Reel, StepInto, Counters } from '../components/Sections.jsx'
import { products } from '../data/products.js'

export default function Home() {
  return (
    <>
      <Hero />
      <CatStrip />
      <FeaturedProducts />
      <FeatureStrip />
      <Explore />
      <BannerToo to="/collections/new-arrivals" />
      <ProductRow title="New Arrivals" to="/collections/new-arrivals" list={products.filter((p) => p.isNew)} />
      <BannerBite />
      <ProductRow title="Popular Picks" to="/collections/popular" list={products.filter((p) => p.popular)} />
      <WayToCute />
      <ClientSays />
      <Reel />
      <StepInto />
      <Counters />
      <BannerCool />
    </>
  )
}
