/**
 * Fragrance collections - categories grid
 */

import { Link } from 'react-router-dom'
import type { Category } from '../../types'
import { ROUTES } from '../../config/constants'

interface FragranceCollectionsProps {
  categories: Category[]
}

export function FragranceCollections({ categories }: FragranceCollectionsProps) {
  if (categories.length === 0) return null

  return (
    <section className="py-24 px-6 lux-section">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest text-center mb-4">
          Collections
        </h2>
        <p className="text-amber-200/70 text-center tracking-widest text-sm mb-16">
          Explore by fragrance family
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={ROUTES.collection(category.slug)}
              className="on-media group relative aspect-[4/5] overflow-hidden border border-amber-900/20 hover:border-amber-600/40 transition-all duration-500"
            >
              <img
                src={category.banner_media?.url || `https://placehold.co/600x800/1a1a1a/4a3728?text=${encodeURIComponent(category.name)}`}
                alt={category.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h3 className="font-serif text-2xl text-amber-100 group-hover:text-amber-50 transition-colors">
                  {category.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
