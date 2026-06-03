/**
 * API service - fetch data from backend
 */

import { APP_CONFIG } from '../config/constants'
import type {
  Product,
  Category,
  Testimonial,
  ContentBlock,
  PaginatedProducts,
  CategoryWithProducts,
} from '../types'

export interface HeroData {
  title: string
  subtitle: string
  video_url: string | null
}

export interface ProductsParams {
  page?: number
  per_page?: number
  category?: string
  featured?: boolean
  sort?: 'name' | 'price_asc' | 'price_desc'
}

export interface CategoryProductsParams {
  page?: number
  per_page?: number
}

async function get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
  const url = new URL(`${APP_CONFIG.backendUrl}${path}`)
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    })
  }
  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
  return res.json()
}

export const api = {
  // Content
  getHomeHero: () => get<HeroData>('/api/content/home/hero'),

  // Categories
  getCategories: (includeChildren = false) =>
    get<Category[]>('/api/categories', { include_children: includeChildren }),
  getCategory: (slug: string) => get<Category>(`/api/categories/${slug}`),
  getCategoryProducts: (slug: string, params: CategoryProductsParams = {}) =>
    get<CategoryWithProducts>(`/api/categories/${slug}/products`, params as Record<string, number>),

  // Products
  getProducts: (params: ProductsParams = {}) =>
    get<PaginatedProducts>('/api/products', params as Record<string, string | number | boolean>),
  getProduct: (slug: string) => get<Product>(`/api/products/${slug}`),

  // Legacy (used by homepage mock data sections)
  getFeaturedProducts: () =>
    get<PaginatedProducts>('/api/products', { featured: true, per_page: 4 })
      .then((r) => r.products),
  getTestimonials: () => get<Testimonial[]>('/api/testimonials'),
  getContentBlock: (key: string) => get<ContentBlock>(`/api/content-blocks/${key}`),
}
