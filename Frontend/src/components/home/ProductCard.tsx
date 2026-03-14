/**
 * Luxury product card with hover animations
 */

import type { Product } from '../../types'
import { formatPrice } from '../../utils/helpers'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const imageUrl = product.primary_media?.url || `https://placehold.co/400x600/1a1a1a/4a3728?text=${encodeURIComponent(product.name)}`

  return (
    <article className="group relative">
      <div className="overflow-hidden bg-gradient-to-b from-amber-950/30 to-black/50 border border-amber-900/20 backdrop-blur-sm transition-all duration-500 hover:border-amber-600/40 hover:shadow-2xl hover:shadow-amber-900/20">
        <div className="aspect-[3/4] relative overflow-hidden">
          <img
            src={imageUrl}
            alt={product.primary_media?.alt_text || product.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
        <div className="p-6">
          <p className="text-amber-500/80 text-xs tracking-widest uppercase mb-1">
            {product.brand}
          </p>
          <h3 className="font-serif text-xl text-amber-100 group-hover:text-amber-50 transition-colors">
            {product.name}
          </h3>
          {product.base_price != null && (
            <p className="mt-2 text-amber-300/90 text-sm">
              {formatPrice(product.base_price)}
            </p>
          )}
        </div>
      </div>
      <a
        href={`/product/${product.slug}`}
        className="absolute inset-0 z-10"
        aria-label={`View ${product.name}`}
      />
    </article>
  )
}
