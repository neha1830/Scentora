/**
 * Shared TypeScript types
 */

export interface Product {
  id: number
  name: string
  slug: string
  brand?: string
  description?: string
  short_description?: string
  base_price?: number
  primary_media?: Media
  is_featured: boolean
  is_active: boolean
}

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
  banner_media?: Media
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
