/**
 * API service - fetch data from backend
 */

import { APP_CONFIG } from '../config/constants'
import type { Product, Category, Testimonial, ContentBlock } from '../types'

const BASE_URL = APP_CONFIG.apiBaseUrl

async function fetchApi<T>(endpoint: string): Promise<T> {
  const base = endpoint.startsWith('/api/') ? APP_CONFIG.backendUrl : APP_CONFIG.apiBaseUrl
  const url = `${base}${endpoint}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export interface HeroData {
  title: string
  subtitle: string
  video_url: string | null
}

export const api = {
  getHomeHero: () => fetchApi<HeroData>('/api/content/home/hero'),
  getFeaturedProducts: () => fetchApi<Product[]>('/products/featured'),
  getNewArrivals: () => fetchApi<Product[]>('/products/new-arrivals'),
  getCategories: () => fetchApi<Category[]>('/categories'),
  getTestimonials: () => fetchApi<Testimonial[]>('/testimonials'),
  getContentBlock: (key: string) => fetchApi<ContentBlock>(`/content-blocks/${key}`),
}
