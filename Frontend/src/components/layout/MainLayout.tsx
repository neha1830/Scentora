/**
 * Main layout wrapper with header and footer
 */

import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from '../CartDrawer'

export function MainLayout() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <CartDrawer />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
