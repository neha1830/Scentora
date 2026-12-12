/**
 * Shared TypeScript types
 */

export interface Media {
  id: number
  url: string
  alt_text?: string
  media_type: 'IMAGE' | 'VIDEO' | 'DOCUMENT'
  category?: string
}

export interface Category {
  id: number
  name: string
  slug: string
  description?: string
  sort_order?: number
  banner_media?: Media
  subcategories?: Category[]
}

export interface ProductVariant {
  id?: number
  size_ml: number
  actual_price: number
  selling_price: number
  discount_percent?: number | null
  has_discount?: boolean
}

export interface Product {
  id: number
  name: string
  slug: string
  brand?: string
  description?: string
  short_description?: string
  base_price?: number
  variants?: ProductVariant[]
  concentration?: string
  gender?: string
  top_notes?: string
  heart_notes?: string
  base_notes?: string
  longevity?: string
  sillage?: string
  primary_media?: Media
  categories?: Category[]
  is_featured: boolean
  is_active: boolean
}

export interface Testimonial {
  id: number
  customer_name: string
  text: string
  rating?: number
}

export interface ContentBlock {
  id: number
  key: string
  title?: string
  subtitle?: string
  body?: string
}

export interface Pagination {
  page: number
  per_page: number
  total: number
  pages: number
}

export interface PaginatedProducts {
  products: Product[]
  pagination: Pagination
}

export interface CategoryWithProducts {
  category: Category
  products: Product[]
  pagination: Pagination
}
