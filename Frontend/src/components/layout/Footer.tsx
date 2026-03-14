/**
 * Site footer - luxury minimal
 */

import { Link } from 'react-router-dom'
import { APP_CONFIG } from '../../config/constants'

export function Footer() {
  return (
    <footer className="bg-black border-t border-amber-900/20 py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <h3 className="font-serif text-xl tracking-widest text-amber-100 mb-4">
              {APP_CONFIG.name}
            </h3>
            <p className="text-amber-100/60 text-sm leading-relaxed">
              {APP_CONFIG.tagline}. Crafted for the discerning.
            </p>
          </div>
          <div>
            <h4 className="text-sm tracking-widest uppercase text-amber-200/80 mb-4">Explore</h4>
            <ul className="space-y-2">
              <li><Link to="/collections" className="text-amber-100/70 hover:text-amber-300 text-sm transition-colors">Collections</Link></li>
              <li><Link to="/shop" className="text-amber-100/70 hover:text-amber-300 text-sm transition-colors">Shop All</Link></li>
              <li><Link to="/about" className="text-amber-100/70 hover:text-amber-300 text-sm transition-colors">Our Story</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm tracking-widest uppercase text-amber-200/80 mb-4">Contact</h4>
            <p className="text-amber-100/70 text-sm">support@scentora.com</p>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-amber-900/20 text-center text-amber-100/50 text-xs tracking-widest">
          © {new Date().getFullYear()} {APP_CONFIG.name}. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
