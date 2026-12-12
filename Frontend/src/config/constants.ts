/**
 * App constants and configuration
 */

export const APP_CONFIG = {
  name: 'Balvarri',
  tagline: 'Luxury Fragrances',
  supportEmail: 'support@balvarri.com',
  apiBaseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  backendUrl: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001',
  /** Same-origin static hero video — served by nginx, not proxied through the API. */
  heroVideoUrl: import.meta.env.VITE_HERO_VIDEO_URL || '/hero-video.mp4',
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
  adminUsers: '/admin/users',
  adminWebsite: '/admin/website',
} as const
