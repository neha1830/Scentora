/**
 * Size variant picker for quick add-to-cart (shop, home, collections).
 */

import { useEffect, useMemo, useState } from 'react'
import type { Product, ProductVariant } from '../types'
import { formatPrice } from '../utils/helpers'
import { displayDiscountPercent } from '../config/productSizes'
import { useCart } from '../contexts/CartContext'

interface AddToCartModalProps {
  product: Product
  open: boolean
  onClose: () => void
}

export function AddToCartModal({ product, open, onClose }: AddToCartModalProps) {
  const { addItem } = useCart()
  const variants = product.variants ?? []
  const [selectedSizeMl, setSelectedSizeMl] = useState<number | null>(null)

  useEffect(() => {
    if (open && variants.length) {
      setSelectedSizeMl(variants[0].size_ml)
    }
  }, [open, variants])

  const selectedVariant = useMemo(() => {
    if (!variants.length) return null
    return variants.find(v => v.size_ml === selectedSizeMl) ?? variants[0]
  }, [variants, selectedSizeMl])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const imageUrl =
    product.primary_media?.url ||
    `https://placehold.co/400x600/1a1a1a/4a3728?text=${encodeURIComponent(product.name)}`

  const handleAdd = () => {
    if (selectedVariant) {
      addItem({
        id: product.id,
        sizeMl: selectedVariant.size_ml,
        slug: product.slug,
        name: product.name,
        brand: product.brand ?? null,
        price: selectedVariant.selling_price,
        imageUrl: product.primary_media?.url ?? null,
      })
    } else {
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
    onClose()
  }

  return (
    <>
      <div
        className="fixed inset-0 bg-black/75 z-[60] backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[61] mx-auto max-w-md bg-lux-surface border border-amber-400/25 shadow-2xl shadow-black/50"
        role="dialog"
        aria-modal
        aria-labelledby="add-to-cart-title"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-amber-400/15">
          <div>
            <p className="text-amber-400/60 text-xs tracking-[0.2em] uppercase">Add to Cart</p>
            <h2 id="add-to-cart-title" className="font-serif text-xl text-amber-50 mt-1">
              {product.name}
            </h2>
            {product.brand && (
              <p className="text-amber-400/50 text-xs tracking-widest mt-0.5">{product.brand}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-amber-400/50 hover:text-amber-300 transition-colors p-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5">
          <div className="flex gap-4 mb-6">
            <div className="w-20 h-24 bg-stone-100 border border-stone-200 flex-shrink-0 overflow-hidden">
              <img src={imageUrl} alt={product.name} className="w-full h-full object-cover" />
            </div>
            {variants.length > 0 ? (
              <div className="flex-1 min-w-0">
                <p className="text-xs tracking-[0.25em] uppercase text-amber-500/70 mb-3">Select Size</p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v: ProductVariant) => (
                    <button
                      key={v.size_ml}
                      type="button"
                      onClick={() => setSelectedSizeMl(v.size_ml)}
                      className={`px-3 py-1.5 border text-xs tracking-widest transition-all ${
                        selectedVariant?.size_ml === v.size_ml
                          ? 'border-amber-400/70 text-amber-100 bg-amber-500/15'
                          : 'border-amber-900/40 text-amber-400/70 hover:border-amber-600/50'
                      }`}
                    >
                      {v.size_ml} ml
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-amber-300 text-lg self-center">
                {product.base_price != null ? formatPrice(product.base_price) : '—'}
              </p>
            )}
          </div>

          {selectedVariant && (
            <VariantPrice variant={selectedVariant} />
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={variants.length > 0 && !selectedVariant}
            className="w-full py-3.5 mt-2 bg-amber-400/15 border border-amber-400/50 text-amber-100 tracking-[0.2em] text-sm uppercase hover:bg-amber-400/25 hover:border-amber-400 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </>
  )
}

function VariantPrice({ variant }: { variant: ProductVariant }) {
  const discountPct = displayDiscountPercent(variant)
  return (
    <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1 mb-4">
      <p className="text-xl text-amber-300 tracking-widest">{formatPrice(variant.selling_price)}</p>
      {variant.has_discount && variant.actual_price > variant.selling_price && (
        <p className="text-base text-amber-500/50 line-through tracking-widest">
          {formatPrice(variant.actual_price)}
        </p>
      )}
      {discountPct != null && discountPct > 0 && (
        <span className="text-xs font-medium text-emerald-400/90 tracking-widest">
          {discountPct}% OFF
        </span>
      )}
    </div>
  )
}
