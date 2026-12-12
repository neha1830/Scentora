/**
 * Mock data for development - replace with API calls when backend is ready
 */

import type { Product, Category, Testimonial } from '../types'

export const mockProducts: Product[] = [
  {
    id: 1,
    name: 'Midnight Oud',
    slug: 'midnight-oud',
    brand: 'Balvarri',
    base_price: 12900,
    is_featured: true,
    is_active: true,
  },
  {
    id: 2,
    name: 'Velvet Rose',
    slug: 'velvet-rose',
    brand: 'Balvarri',
    base_price: 14900,
    is_featured: true,
    is_active: true,
  },
  {
    id: 3,
    name: 'Amber Nights',
    slug: 'amber-nights',
    brand: 'Balvarri',
    base_price: 11900,
    is_featured: true,
    is_active: true,
  },
  {
    id: 4,
    name: 'Saffron Silk',
    slug: 'saffron-silk',
    brand: 'Balvarri',
    base_price: 13900,
    is_featured: false,
    is_active: true,
  },
]

export const mockCategories: Category[] = [
  { id: 1, name: 'Women', slug: 'women' },
  { id: 2, name: 'Men', slug: 'men' },
  { id: 3, name: 'Unisex', slug: 'unisex' },
  { id: 4, name: 'Gift Sets', slug: 'gift-sets' },
]

export const mockTestimonials: Testimonial[] = [
  {
    id: 1,
    customer_name: 'Aisha K.',
    text: 'Absolutely divine. The longevity is incredible and the scent is pure luxury.',
    rating: 5,
  },
  {
    id: 2,
    customer_name: 'James M.',
    text: 'Best perfume I have ever owned. The attention to detail is remarkable.',
    rating: 5,
  },
  {
    id: 3,
    customer_name: 'Sophie L.',
    text: 'Elegant, sophisticated, and unforgettable. Balvarri never disappoints.',
    rating: 5,
  },
]
