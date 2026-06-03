/**
 * Collection detail page — products within a single category.
 *
 * When accessed at /collections (no slug), it defaults to the "collections"
 * top-level category and lets the user filter by subcategory via the ?sub=
 * query param, so the URL stays stable and no navigation away occurs.
 */

import { useState, useEffect } from 'react'
import { Link, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { api } from '../services/api'
import { ROUTES } from '../config/constants'
import { ProductCard } from '../components/home/ProductCard'
import type { Category, Product, Pagination } from '../types'

export function CollectionDetailPage() {
  // Derive slug from the URL pathname when there's no :slug param
  // e.g. /collections → 'collections', /home-fragrance → 'home-fragrance'
  const { slug: slugParam } = useParams<{ slug?: string }>()
  const { pathname } = useLocation()
  const slug = slugParam || pathname.replace(/^\//, '') || 'collections'

  const [searchParams, setSearchParams] = useSearchParams()
  const page = Number(searchParams.get('page') || 1)
  // Sub-category filter — only used when slug === 'collections'
  const sub = searchParams.get('sub') || ''

  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  // Fetch category metadata (always by the top-level slug)
  useEffect(() => {
    if (!slug) return
    setError(false)
    api
      .getCategoryProducts(slug, { page: 1, per_page: 1 })
      .then(({ category: cat }) => setCategory(cat))
      .catch(() => setError(true))
  }, [slug])

  // Fetch products — uses sub-category slug when active, otherwise top-level slug
  useEffect(() => {
    const activeSlug = sub || slug
    setLoading(true)
    api
      .getCategoryProducts(activeSlug, { page, per_page: 12 })
      .then(({ products: prods, pagination: pag }) => {
        setProducts(prods)
        setPagination(pag)
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [slug, sub, page])

  const setSubFilter = (subSlug: string) => {
    const next = new URLSearchParams()
    if (subSlug) next.set('sub', subSlug)
    setSearchParams(next)
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-center px-6">
        <div>
          <p className="text-amber-500/60 tracking-widest text-sm uppercase mb-4">404</p>
          <h1 className="font-serif text-4xl text-amber-100 mb-6">Collection Not Found</h1>
          <Link to={ROUTES.collections} className="text-amber-400 tracking-widest text-sm uppercase hover:text-amber-300 transition-colors">
            ← Back to Collections
          </Link>
        </div>
      </div>
    )
  }

  const isCollectionsRoot = slug === 'collections'

  return (
    <div className="min-h-screen bg-black">
      {/* Banner */}
      <div className="relative h-72 md:h-96 overflow-hidden">
        {category?.banner_media?.url ? (
          <img
            src={category.banner_media.url}
            alt={category.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-amber-950/30 via-black to-black" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-12 text-center px-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-amber-500/60 text-xs tracking-widest uppercase mb-4">
            <Link to="/" className="hover:text-amber-400 transition-colors">Home</Link>
            <span>/</span>
            <span className="text-amber-200/80">{category?.name ?? slug}</span>
          </div>
          <h1
            className="font-serif text-5xl md:text-6xl text-amber-50 tracking-widest"
            style={{ textShadow: '0 2px 20px rgba(0,0,0,0.8)' }}
          >
            {loading && !category ? (
              <span className="opacity-0">Loading</span>
            ) : (
              isCollectionsRoot ? 'Collections' : (category?.name ?? slug)
            )}
          </h1>
          {category?.description && (
            <p className="text-amber-200/60 tracking-wide max-w-md mt-4">{category.description}</p>
          )}
          {isCollectionsRoot && !category?.description && (
            <p className="text-amber-200/50 tracking-widest text-sm mt-3">Browse by fragrance collection</p>
          )}
        </div>
      </div>

      {/* Subcategory filter tabs — inline, no navigation */}
      {category?.subcategories && category.subcategories.length > 0 && (
        <div className="border-b border-amber-900/20">
          <div className="max-w-7xl mx-auto px-6 py-6 flex gap-4 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setSubFilter('')}
              className={`flex-shrink-0 px-5 py-2 border text-xs tracking-widest uppercase transition-all ${
                !sub
                  ? 'border-amber-500/60 text-amber-100'
                  : 'border-amber-900/30 text-amber-300/70 hover:border-amber-500/50 hover:text-amber-200'
              }`}
            >
              All
            </button>
            {category.subcategories.map((subCat) => (
              <button
                key={subCat.id}
                onClick={() => setSubFilter(subCat.slug)}
                className={`flex-shrink-0 px-5 py-2 border text-xs tracking-widest uppercase transition-all ${
                  sub === subCat.slug
                    ? 'border-amber-500/60 text-amber-100'
                    : 'border-amber-900/30 text-amber-300/70 hover:border-amber-500/50 hover:text-amber-200'
                }`}
              >
                {subCat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Products */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        {loading ? (
          <ProductGridSkeleton />
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-amber-200/40 tracking-widest">No products in this collection yet.</p>
            <Link
              to={ROUTES.shop}
              className="inline-block mt-6 text-amber-400 text-sm tracking-widest uppercase hover:text-amber-300 transition-colors"
            >
              Browse All →
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-10">
              <p className="text-amber-200/40 text-sm tracking-widest">
                {pagination?.total ?? 0} {pagination?.total === 1 ? 'fragrance' : 'fragrances'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {pagination && pagination.pages > 1 && (
              <Pager
                pagination={pagination}
                onPageChange={(p) => {
                  const next = new URLSearchParams(searchParams)
                  next.set('page', String(p))
                  setSearchParams(next)
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Pager({ pagination, onPageChange }: { pagination: Pagination; onPageChange: (page: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-2 mt-16">
      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`w-10 h-10 text-sm tracking-widest transition-all ${
            p === pagination.page
              ? 'bg-amber-500/20 border border-amber-400/60 text-amber-100'
              : 'border border-amber-900/30 text-amber-300/50 hover:border-amber-600/40 hover:text-amber-200'
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  )
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] bg-amber-950/20 animate-pulse border border-amber-900/10" />
      ))}
    </div>
  )
}
