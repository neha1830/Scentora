/**
 * Home page - luxury perfume landing, fully API-driven
 */

import { useState, useEffect } from 'react'
import {
  HeroSection,
  FeaturedPerfumes,
  NewArrivals,
  ScentFamilies,
  ShopByOccasion,
  BrandStory,
  Testimonials,
  Newsletter,
} from '../components/home'
import { useHeroData } from '../hooks/useHeroData'
import { APP_CONFIG } from '../config/constants'
import { api } from '../services/api'
import type { Product, Testimonial } from '../types'
import { PromoPopup } from '../components/PromoPopup'

export function HomePage() {
  const { data: heroData } = useHeroData()
  const [featured, setFeatured] = useState<Product[]>([])
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])

  useEffect(() => {
    api.getFeaturedProducts()
      .then(setFeatured)
      .catch(console.error)
  }, [])

  useEffect(() => {
    api.getProducts({ per_page: 8, sort: 'name' })
      .then((r) => setAllProducts(r.products))
      .catch(console.error)
  }, [])

  useEffect(() => {
    api.getTestimonials()
      .then(setTestimonials)
      .catch(console.error)
  }, [])

  const videoSrc =
    heroData.video_url
      ? heroData.video_url.startsWith('http')
        ? heroData.video_url
        : `${APP_CONFIG.backendUrl}${heroData.video_url}`
      : `${APP_CONFIG.backendUrl}/api/content/home/hero/video`

  return (
    <div>
      <PromoPopup />
      <HeroSection
        videoSrc={videoSrc}
        title={heroData.title}
        subtitle={heroData.subtitle}
      />
      <FeaturedPerfumes products={featured} />
      <NewArrivals products={allProducts} />
      <ScentFamilies />
      <ShopByOccasion />
      <BrandStory />
      <Testimonials testimonials={testimonials} />
      <Newsletter />
    </div>
  )
}
