/**
 * Site footer - luxury minimal
 */

import { Link } from 'react-router-dom'
import { APP_CONFIG, ROUTES } from '../../config/constants'
import { useSite } from '../../contexts/SiteContext'

export function Footer() {
  const { settings } = useSite()
  const name = settings.site_name || APP_CONFIG.name
  const email = settings.support_email || APP_CONFIG.supportEmail
  return (
    <footer className="bg-lux-bg-alt border-t border-amber-700/25 py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <h3 className="font-serif text-xl tracking-widest text-amber-100 mb-4">
              {name}
            </h3>
            <p className="text-amber-100/85 text-sm leading-relaxed">
              {settings.tagline || APP_CONFIG.tagline}. {settings.footer_text || 'Crafted for the discerning.'}
            </p>
          </div>
          <div>
            <h4 className="text-sm tracking-widest uppercase text-amber-200/80 mb-4">Explore</h4>
            <ul className="space-y-2">
              <li><Link to={ROUTES.home} className="text-stone-600 hover:text-stone-950 text-sm transition-colors">Home</Link></li>
              <li><Link to={ROUTES.shop} className="text-stone-600 hover:text-stone-950 text-sm transition-colors">Shop All</Link></li>
              <li><Link to={ROUTES.collections} className="text-stone-600 hover:text-stone-950 text-sm transition-colors">Collections</Link></li>
              <li><Link to="/home-fragrance" className="text-stone-600 hover:text-stone-950 text-sm transition-colors">Home Fragrance</Link></li>
              <li><Link to="/bath-body-care" className="text-stone-600 hover:text-stone-950 text-sm transition-colors">Bath & Body</Link></li>
              <li><Link to={ROUTES.account} className="text-stone-600 hover:text-stone-950 text-sm transition-colors">My Account</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm tracking-widest uppercase text-stone-500 mb-4">Contact</h4>
            <a href={`mailto:${email}`} className="text-stone-600 hover:text-stone-950 text-sm transition-colors">
              {email}
            </a>
            {settings.support_phone && (
              <p className="text-stone-600 text-sm mt-2">{settings.support_phone}</p>
            )}
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-amber-700/25 text-center text-amber-200/75 text-xs tracking-widest">
          © {new Date().getFullYear()} {name}. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
