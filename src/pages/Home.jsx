import { Hero, BannerToo, BannerBite, BannerCool } from '../components/Banners.jsx'
import { CatStrip, FeaturedProducts, FeatureStrip, ProductRow, WayToCute, ClientSays, Reel, StepInto } from '../components/Sections.jsx'
import { products } from '../data/products.js'

export default function Home() {
  return (
    <>
      <Hero />
      <CatStrip />
      <FeaturedProducts />
      <FeatureStrip />
      <BannerToo to="/collections/new-arrivals" />
      <ProductRow title="Fresh Drops" to="/collections/new-arrivals" list={products.filter((p) => p.isNew)} />
      <BannerBite />
      <ProductRow title="Crowd Favourites" to="/collections/popular" list={products.filter((p) => p.popular)} />
      <WayToCute />
      <ClientSays />
      <Reel />
      <StepInto />
      <BannerCool />
    </>
  )
}
