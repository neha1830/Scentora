/**
 * Collections page - all fragrance categories
 */

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { ROUTES, APP_CONFIG } from '../config/constants'
import type { Category } from '../types'

export function CollectionsPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getCategories(true)
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-lux-bg">
      {/* Page header */}
      <div className="relative py-28 px-6 text-center border-b border-amber-900/20">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-950/10 to-transparent pointer-events-none" />
        <p className="text-amber-500 text-xs tracking-[0.3em] uppercase mb-4">{APP_CONFIG.name}</p>
        <h1
          className="font-serif text-5xl md:text-7xl text-amber-50 tracking-widest mb-6"
          style={{ textShadow: '0 0 40px rgba(180,120,40,0.2)' }}
        >
          Collections
        </h1>
        <p className="text-amber-200/60 tracking-widest max-w-md mx-auto">
          Explore our curated fragrance families — each a world unto itself.
        </p>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        {loading ? (
          <CollectionsGridSkeleton />
        ) : categories.length === 0 ? (
          <p className="text-center text-amber-200/40 tracking-widest py-20">
            No collections available yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <CollectionCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CollectionCard({ category }: { category: Category }) {
  const placeholder = `https://placehold.co/600x800/0d0d0d/4a3728?text=${encodeURIComponent(category.name)}`

  return (
    <Link
      to={ROUTES.collection(category.slug)}
      className="group relative aspect-[4/5] overflow-hidden border border-amber-900/20 hover:border-amber-600/40 transition-all duration-500 block"
    >
      <img
        src={category.banner_media?.url || placeholder}
        alt={category.name}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <h2 className="font-serif text-2xl text-amber-100 group-hover:text-amber-50 transition-colors mb-1">
          {category.name}
        </h2>
        {category.description && (
          <p className="text-amber-200/50 text-sm tracking-wide line-clamp-2">
            {category.description}
          </p>
        )}
        {category.subcategories && category.subcategories.length > 0 && (
          <p className="text-amber-500/70 text-xs tracking-widest uppercase mt-3">
            {category.subcategories.length} subcategories
          </p>
        )}
      </div>
      {/* Corner accent */}
      <div className="absolute top-4 right-4 w-6 h-6 border-t border-r border-amber-500/0 group-hover:border-amber-400/60 transition-all duration-500" />
    </Link>
  )
}

function CollectionsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[4/5] bg-amber-950/20 animate-pulse border border-amber-900/10" />
      ))}
    </div>
  )
}
