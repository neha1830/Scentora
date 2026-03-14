/**
 * Site header - minimal luxury style
 */

import { Link } from 'react-router-dom'
import { APP_CONFIG } from '../../config/constants'

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-amber-900/30">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-serif text-2xl tracking-widest text-amber-100 hover:text-amber-300 transition-colors">
          {APP_CONFIG.name}
        </Link>
        <nav className="flex gap-8">
          <Link to="/" className="text-sm tracking-widest uppercase text-amber-100/90 hover:text-amber-300 transition-colors">
            Home
          </Link>
          <Link to="/collections" className="text-sm tracking-widest uppercase text-amber-100/90 hover:text-amber-300 transition-colors">
            Collections
          </Link>
          <Link to="/shop" className="text-sm tracking-widest uppercase text-amber-100/90 hover:text-amber-300 transition-colors">
            Shop
          </Link>
        </nav>
      </div>
    </header>
  )
}
