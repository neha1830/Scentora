import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppRouter } from './routes'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import { SiteProvider } from './contexts/SiteContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <SiteProvider>
        <CartProvider>
          <AppRouter />
        </CartProvider>
      </SiteProvider>
    </AuthProvider>
  </StrictMode>,
)
