import { Hero, BannerToo, BannerCool } from '../components/Banners.jsx'
import { CatStrip, FeaturedProducts, FeatureStrip, ProductRow, WayToCute, ClientSays, Reel, StepInto } from '../components/Sections.jsx'
import { LazySection } from '../components/Skeleton.jsx'
import { products } from '../data/products.js'

export default function Home() {
  return (
    <>
      <CatStrip />
      <Hero />
      <FeaturedProducts />
      <FeatureStrip />
      <LazySection height={260}>
        <BannerToo to="/collections/gift-picks" />
      </LazySection>
      <LazySection cards={5}>
        <ProductRow title="Fresh Drops" to="/collections/new-arrivals" list={products.filter((p) => p.isNew)} />
      </LazySection>
      <LazySection height={260}>
        <BannerCool to="/collections/home-room-decor" />
      </LazySection>
      <LazySection cards={5}>
        <ProductRow title="Crowd Favourites" to="/collections/popular" list={products.filter((p) => p.popular)} />
      </LazySection>
      <LazySection height={300}>
        <WayToCute />
      </LazySection>
      <LazySection height={280}>
        <ClientSays />
      </LazySection>
      <LazySection height={340}>
        <Reel />
      </LazySection>
      <LazySection height={320}>
        <StepInto />
      </LazySection>
    </>
  )
}
