/**
 * 404 Not Found page
 */

import { Link } from 'react-router-dom'
import { ROUTES } from '../config/constants'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-lux-bg flex items-center justify-center text-center px-6">
      <div>
        <p
          className="font-serif text-[8rem] md:text-[12rem] leading-none text-amber-900/20 select-none"
          aria-hidden
        >
          404
        </p>
        <h1 className="font-serif text-3xl md:text-5xl text-amber-100 tracking-widest -mt-6 mb-4">
          Page Not Found
        </h1>
        <p className="text-amber-200/50 tracking-widest max-w-sm mx-auto mb-10">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to={ROUTES.home}
            className="px-8 py-3 bg-amber-500/10 border border-amber-400/50 text-amber-100 tracking-widest text-sm uppercase hover:bg-amber-400/20 transition-all"
          >
            Home
          </Link>
          <Link
            to={ROUTES.shop}
            className="px-8 py-3 border border-amber-900/40 text-amber-300/70 tracking-widest text-sm uppercase hover:border-amber-600/40 hover:text-amber-200 transition-all"
          >
            Shop All
          </Link>
        </div>
      </div>
    </div>
  )
}
