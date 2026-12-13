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
import { useSite } from '../contexts/SiteContext'
import { api } from '../services/api'
import type { Product, Testimonial } from '../types'
import { PromoPopup } from '../components/PromoPopup'

export function HomePage() {
  const { data: heroData } = useHeroData()
  const { block } = useSite()
  const featuredCopy = block('home_featured')
  const arrivalsCopy = block('home_arrivals')
  const scentCopy = block('home_scent')
  const occasionCopy = block('home_occasion')
  const story = block('brand_story')
  const reviewCopy = block('home_testimonials')
  const news = block('newsletter')
  const hero = block('home_hero')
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

  const videoSrc = (() => {
    const url = heroData.video_url || APP_CONFIG.heroVideoUrl
    if (url.startsWith('http')) return url
    if (url.startsWith('/api')) return `${APP_CONFIG.backendUrl}${url}`
    return url
  })()

  return (
    <div>
      <PromoPopup />
      <HeroSection
        imageSrc={String(hero?.extra?.image_url || '')}
        videoSrc={hero?.extra?.image_url ? '' : String(hero?.extra?.video_url || videoSrc)}
        title={hero?.title || heroData.title}
        subtitle={hero?.subtitle || heroData.subtitle}
        cta={hero?.body || 'Shop the collection'}
      />
      <FeaturedPerfumes products={featured} title={featuredCopy?.title} subtitle={featuredCopy?.subtitle} />
      <NewArrivals products={allProducts} title={arrivalsCopy?.title} subtitle={arrivalsCopy?.subtitle} />
      <ScentFamilies eyebrow={scentCopy?.subtitle} title={scentCopy?.title} />
      <ShopByOccasion eyebrow={occasionCopy?.subtitle} title={occasionCopy?.title} />
      <BrandStory
        title={story?.title}
        subtitle={story?.subtitle}
        body={story?.body}
        imageUrl={String(story?.extra?.image_url || '') || undefined}
      />
      <Testimonials testimonials={testimonials} title={reviewCopy?.title} subtitle={reviewCopy?.subtitle} />
      <Newsletter title={news?.title} subtitle={news?.subtitle} button={news?.body || undefined} />
    </div>
  )
}
