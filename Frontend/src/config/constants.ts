/**
 * App constants and configuration
 */

export const APP_CONFIG = {
  name: 'Scentora',
  tagline: 'Luxury Fragrances',
  apiBaseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  backendUrl: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001',
} as const

export const ROUTES = {
  home: '/',
} as const
