/**
 * App constants and configuration
 */

export const APP_CONFIG = {
  name: 'Bzora',
  tagline: 'Luxury Fragrances',
  apiBaseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  backendUrl: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001',
} as const

export const ROUTES = {
  home: '/',
  collections: '/collections',
  collection: (slug: string) => `/collections/${slug}`,
  shop: '/shop',
  product: (slug: string) => `/product/${slug}`,
  login: '/login',
  signup: '/signup',
  account: '/account',
  checkout: '/checkout',
  admin: '/admin',
  adminProducts: '/admin/products',
  adminCategories: '/admin/categories',
  adminOrders: '/admin/orders',
} as const
