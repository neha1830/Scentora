/**
 * Main layout wrapper with header and footer
 */

import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from '../CartDrawer'
import { BagSignIn } from '../BagSignIn'

export function MainLayout() {
  return (
    <div className="storefront min-h-screen bg-lux-bg text-stone-900">
      <Header />
      <CartDrawer />
      <BagSignIn />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
