/**
 * Product detail page — notes pyramid, details, gallery
 */

import { useState, useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../services/api'
import { ROUTES } from '../config/constants'
import { displayDiscountPercent } from '../config/productSizes'
import { formatPrice } from '../utils/helpers'
import type { Product } from '../types'
import { useCart } from '../contexts/CartContext'

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [wishlisted, setWishlisted] = useState(false)
  const [selectedSizeMl, setSelectedSizeMl] = useState<number | null>(null)
  const { addItem } = useCart()

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    setError(false)
    setSelectedSizeMl(null)
    api
      .getProduct(slug)
      .then(setProduct)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [slug])

  const selectedVariant = useMemo(() => {
    if (!product?.variants?.length) return null
    const match = product.variants.find(v => v.size_ml === selectedSizeMl)
    return match ?? product.variants[0]
  }, [product, selectedSizeMl])

  useEffect(() => {
    if (product?.variants?.length && selectedSizeMl == null) {
      setSelectedSizeMl(product.variants[0].size_ml)
    }
  }, [product, selectedSizeMl])

  if (loading) return <ProductDetailSkeleton />

  if (error || !product) {
    return (
      <div className="min-h-screen bg-lux-bg flex items-center justify-center text-center px-6">
        <div>
          <p className="text-amber-500/60 text-xs tracking-widest uppercase mb-4">404</p>
          <h1 className="font-serif text-4xl text-amber-100 mb-6">Fragrance Not Found</h1>
          <Link to={ROUTES.shop} className="text-amber-400 tracking-widest text-sm uppercase hover:text-amber-300 transition-colors">
            ← Back to Shop
          </Link>
        </div>
      </div>
    )
  }

  const imageUrl =
    product.primary_media?.url ||
    `https://placehold.co/800x1000/0d0d0d/4a3728?text=${encodeURIComponent(product.name)}`

  const topNotes = product.top_notes?.split(',').map((n) => n.trim()).filter(Boolean) ?? []
  const heartNotes = product.heart_notes?.split(',').map((n) => n.trim()).filter(Boolean) ?? []
  const baseNotes = product.base_notes?.split(',').map((n) => n.trim()).filter(Boolean) ?? []
  const hasNotes = topNotes.length > 0 || heartNotes.length > 0 || baseNotes.length > 0

  return (
    <div className="min-h-screen bg-lux-bg pt-[72px]">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <nav className="flex items-center gap-2 text-xs tracking-widest uppercase text-amber-500/60">
          <Link to={ROUTES.shop} className="hover:text-amber-400 transition-colors">Shop</Link>
          {product.categories && product.categories.length > 0 && (
            <>
              <span>/</span>
              <Link
                to={ROUTES.collection(product.categories[0].slug)}
                className="hover:text-amber-400 transition-colors"
              >
                {product.categories[0].name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-amber-200/70">{product.name}</span>
        </nav>
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">

          {/* Left — image */}
          <div className="relative">
            <div className="aspect-[3/4] overflow-hidden border border-amber-900/20 bg-gradient-to-b from-amber-950/10 to-black">
              <img
                src={imageUrl}
                alt={product.primary_media?.alt_text || product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Decorative corner accents */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t border-l border-amber-500/30" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-amber-500/30" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-amber-500/30" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-amber-500/30" />
          </div>

          {/* Right — info */}
          <div className="lg:pt-4">
            {/* Brand */}
            <p className="text-amber-500/80 text-xs tracking-[0.3em] uppercase mb-3">
              {product.brand}
            </p>

            {/* Name */}
            <h1
              className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest mb-4 leading-tight"
              style={{ textShadow: '0 0 40px rgba(180,120,40,0.1)' }}
            >
              {product.name}
            </h1>

            {/* Tags row */}
            <div className="flex flex-wrap gap-2 mb-6">
              {product.concentration && <Tag label={product.concentration} />}
              {product.gender && <Tag label={product.gender} />}
              {product.longevity && <Tag label={product.longevity} />}
              {product.sillage && <Tag label={`Sillage: ${product.sillage}`} />}
            </div>

            {/* Size & price */}
            {product.variants && product.variants.length > 0 ? (
              <div className="mb-6">
                <p className="text-xs tracking-[0.3em] uppercase text-amber-500/70 mb-3">Select Size</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {product.variants.map(v => (
                    <button
                      key={v.size_ml}
                      type="button"
                      onClick={() => setSelectedSizeMl(v.size_ml)}
                      className={`px-4 py-2 border text-sm tracking-widest transition-all ${
                        selectedVariant?.size_ml === v.size_ml
                          ? 'border-amber-400/70 text-amber-100 bg-amber-500/15'
                          : 'border-amber-900/40 text-amber-400/70 hover:border-amber-600/50'
                      }`}
                    >
                      {v.size_ml} ml
                    </button>
                  ))}
                </div>
                {selectedVariant && (() => {
                  const discountPct = displayDiscountPercent(selectedVariant)
                  return (
                    <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                      <p className="text-2xl text-amber-300 tracking-widest">
                        {formatPrice(selectedVariant.selling_price)}
                      </p>
                      {selectedVariant.has_discount && (
                        <p className="text-lg text-amber-500/50 line-through tracking-widest">
                          {formatPrice(selectedVariant.actual_price)}
                        </p>
                      )}
                      {discountPct != null && discountPct > 0 && (
                        <span className="text-sm font-medium text-emerald-400/90 tracking-widest">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>
                  )
                })()}
              </div>
            ) : product.base_price != null ? (
              <p className="text-2xl text-amber-300 tracking-widest mb-6">
                {formatPrice(product.base_price)}
              </p>
            ) : null}

            {/* Short description */}
            {product.short_description && (
              <p className="text-amber-200/70 leading-relaxed text-base mb-8 border-l-2 border-amber-800/40 pl-4">
                {product.short_description}
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-4 mb-12">
              <button
                onClick={() => {
                  if (!product) return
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
                }}
                disabled={product.variants?.length ? !selectedVariant : false}
                className="flex-1 py-4 bg-stone-900 text-white tracking-widest text-sm uppercase hover:bg-stone-800 transition-all duration-300"
              >
                Add to Cart
              </button>
              <button
                onClick={() => setWishlisted((w) => !w)}
                className={`px-5 py-4 border transition-all duration-300 ${
                  wishlisted
                    ? 'border-amber-400/60 text-amber-300 bg-amber-500/10'
                    : 'border-amber-900/40 text-amber-500/60 hover:border-amber-600/40 hover:text-amber-400'
                }`}
                aria-label="Wishlist"
              >
                {wishlisted ? '♥' : '♡'}
              </button>
            </div>

            {/* Fragrance notes pyramid */}
            {hasNotes && (
              <div className="border border-amber-900/20 p-6 mb-8">
                <h2 className="font-serif text-lg text-amber-100 tracking-widest mb-6 text-center">
                  Fragrance Pyramid
                </h2>
                <div className="space-y-5">
                  {topNotes.length > 0 && (
                    <NoteRow tier="Top Notes" notes={topNotes} accent="amber-300" width="60%" />
                  )}
                  {heartNotes.length > 0 && (
                    <NoteRow tier="Heart Notes" notes={heartNotes} accent="amber-400" width="80%" />
                  )}
                  {baseNotes.length > 0 && (
                    <NoteRow tier="Base Notes" notes={baseNotes} accent="amber-600" width="100%" />
                  )}
                </div>
              </div>
            )}

            {/* Full description */}
            {product.description && (
              <div className="border-t border-amber-900/20 pt-8">
                <h2 className="text-xs tracking-[0.3em] uppercase text-amber-500/70 mb-4">About</h2>
                <p className="text-amber-200/70 leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Categories */}
            {product.categories && product.categories.length > 0 && (
              <div className="border-t border-amber-900/20 pt-6 mt-6">
                <span className="text-xs tracking-[0.3em] uppercase text-amber-500/60 mr-4">Collections</span>
                {product.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={ROUTES.collection(cat.slug)}
                    className="inline-block mr-3 text-amber-300/70 text-sm tracking-widest hover:text-amber-200 transition-colors underline-offset-4 hover:underline"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Tag({ label }: { label: string }) {
  return (
    <span className="px-3 py-1 border border-amber-900/30 text-amber-300/60 text-xs tracking-widest uppercase">
      {label}
    </span>
  )
}

function NoteRow({ tier, notes, accent, width }: {
  tier: string
  notes: string[]
  accent: string
  width: string
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="w-24 shrink-0 text-right">
        <span className="text-amber-500/50 text-xs tracking-widest uppercase">{tier}</span>
      </div>
      <div className="flex-1">
        {/* Visual bar */}
        <div className="h-0.5 bg-amber-900/30 mb-3 relative">
          <div
            className={`absolute left-0 top-0 h-full bg-${accent}/60 transition-all duration-700`}
            style={{ width }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {notes.map((note) => (
            <span
              key={note}
              className="px-2.5 py-1 bg-amber-950/40 border border-amber-900/20 text-amber-200/80 text-xs tracking-wide"
            >
              {note}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-lux-bg pt-[72px]">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <div className="aspect-[3/4] bg-amber-950/20 animate-pulse border border-amber-900/10" />
          <div className="space-y-6 pt-4">
            <div className="h-3 w-24 bg-amber-950/40 animate-pulse" />
            <div className="h-12 w-3/4 bg-amber-950/40 animate-pulse" />
            <div className="h-4 w-48 bg-amber-950/40 animate-pulse" />
            <div className="h-20 bg-amber-950/20 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  )
}
