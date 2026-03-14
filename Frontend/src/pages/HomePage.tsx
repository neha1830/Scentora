/**
 * Home page - luxury perfume landing
 */

import {
  HeroSection,
  FeaturedPerfumes,
  NewArrivals,
  FragranceCollections,
  BrandStory,
  Testimonials,
  Newsletter,
} from '../components/home'
import { mockProducts, mockCategories, mockTestimonials } from '../data/mockData'
import { useHeroData } from '../hooks/useHeroData'
import { APP_CONFIG } from '../config/constants'

export function HomePage() {
  const { data: heroData } = useHeroData()
  const featuredProducts = mockProducts.filter((p) => p.is_featured)
  const newArrivals = [...mockProducts].reverse()

  // Always try video proxy - API may return null if block/media check fails
  const videoSrc =
    heroData.video_url
      ? heroData.video_url.startsWith('http')
        ? heroData.video_url
        : `${APP_CONFIG.backendUrl}${heroData.video_url}`
      : `${APP_CONFIG.backendUrl}/api/content/home/hero/video`

  return (
    <div>
      <HeroSection
        videoSrc={videoSrc}
        title={heroData.title}
        subtitle={heroData.subtitle}
      />
      <FeaturedPerfumes products={featuredProducts} />
      <NewArrivals products={newArrivals} />
      <FragranceCollections categories={mockCategories} />
      <BrandStory />
      <Testimonials testimonials={mockTestimonials} />
      <Newsletter />
    </div>
  )
}
