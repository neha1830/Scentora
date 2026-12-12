/**
 * Luxury product card with hover animations
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types'
import { formatPrice } from '../../utils/helpers'
import { ROUTES } from '../../config/constants'
import { lowestSellingPrice } from '../../config/productSizes'
import { useCart } from '../../contexts/CartContext'
import { AddToCartModal } from '../AddToCartModal'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const imageUrl = product.primary_media?.url || `https://placehold.co/400x600/1a1a1a/4a3728?text=${encodeURIComponent(product.name)}`
  const { addItem } = useCart()
  const [variantModalOpen, setVariantModalOpen] = useState(false)

  const displayPrice = lowestSellingPrice(product.variants ?? []) ?? product.base_price ?? null
  const variants = product.variants ?? []
  const hasVariants = variants.length > 0

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (hasVariants) {
      setVariantModalOpen(true)
      return
    }
    addItem({
      id: product.id,
      sizeMl: null,
      slug: product.slug,
      name: product.name,
      brand: product.brand ?? null,
      price: product.base_price ?? 0,
      imageUrl: product.primary_media?.url ?? null,
    })
  }

  return (
    <>
      <article className="group relative">
        <div className="overflow-hidden bg-lux-surface border border-amber-700/25 transition-all duration-500 hover:border-amber-500/45 hover:shadow-2xl hover:shadow-amber-900/25">
          <div className="aspect-[3/4] relative overflow-hidden">
            <img
              src={imageUrl}
              alt={product.primary_media?.alt_text || product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            {/* Quick add overlay */}
            <div className="on-media absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-6">
              <button
                onClick={handleAddToCart}
                className="relative z-20 px-6 py-2.5 border border-amber-400/60 bg-black/60 text-amber-100 text-xs tracking-[0.2em] uppercase hover:bg-amber-400/20 hover:border-amber-400 transition-all duration-200"
              >
                Add to Cart
              </button>
            </div>
          </div>
          <div className="p-6">
            <p className="text-amber-400/90 text-xs tracking-widest uppercase mb-1">
              {product.brand}
            </p>
            <h3 className="font-serif text-xl text-amber-50 group-hover:text-white transition-colors">
              {product.name}
            </h3>
            {displayPrice != null && (
              <p className="mt-2 text-amber-300 text-sm font-medium">
                {hasVariants ? 'From ' : ''}
                {formatPrice(displayPrice)}
              </p>
            )}
          </div>
        </div>
        <Link
          to={ROUTES.product(product.slug)}
          className="absolute inset-0 z-10"
          aria-label={`View ${product.name}`}
        />
      </article>

      {hasVariants && (
        <AddToCartModal
          product={product}
          open={variantModalOpen}
          onClose={() => setVariantModalOpen(false)}
        />
      )}
    </>
  )
}
