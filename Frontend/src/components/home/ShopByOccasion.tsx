/**
 * Shop by Occasion — dynamic, fetched from /api/categories/shop-by-occasion
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { APP_CONFIG } from '../../config/constants'

interface Occasion {
  id: number
  name: string
  slug: string
  description: string | null
  banner_media: { url: string } | null
}

// UI style map keyed by slug — purely visual, add more as you expand occasions in admin
const STYLE_MAP: Record<string, { accent: string; border: string; badge?: string }> = {
  wedding:          { accent: 'text-rose-300',   border: 'border-rose-900/30 hover:border-rose-600/40',   badge: 'Most Gifted' },
  'daily-wear':     { accent: 'text-amber-300',  border: 'border-amber-900/30 hover:border-amber-600/40'  },
  office:           { accent: 'text-blue-300',   border: 'border-blue-900/30 hover:border-blue-600/40'    },
  'date-night':     { accent: 'text-purple-300', border: 'border-purple-900/30 hover:border-purple-600/40' },
  party:            { accent: 'text-amber-200',  border: 'border-amber-700/40 hover:border-amber-500/50', badge: 'New' },
  evening:          { accent: 'text-purple-300', border: 'border-purple-900/30 hover:border-purple-600/40', badge: 'Best Seller' },
  'gift-sets-occasion': { accent: 'text-amber-300', border: 'border-amber-900/30 hover:border-amber-500/40', badge: 'New' },
}

const FALLBACK_STYLE = { accent: 'text-amber-200', border: 'border-amber-900/30 hover:border-amber-600/40' }

// Wide cards span 2 columns in the mosaic — first and last items
function isWide(index: number, total: number) {
  return index === 0 || index === total - 1
}

export function ShopByOccasion({ eyebrow = 'Find Your Moment', title = 'Shop by Occasion' }: { eyebrow?: string; title?: string }) {
  const [occasions, setOccasions] = useState<Occasion[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/categories/shop-by-occasion`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.subcategories) setOccasions(data.subcategories)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (!loading && occasions.length === 0) return null

  return (
    <section className="py-24 px-6 lux-section-alt">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-amber-400/90 text-xs tracking-[0.4em] uppercase mb-3">{eyebrow}</p>
          <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest mb-4">
            {title}
          </h2>
          <div className="w-12 h-px bg-amber-500/40 mx-auto" />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`h-64 bg-neutral-900/50 animate-pulse ${i === 0 || i === 4 ? 'lg:col-span-2' : ''}`}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {occasions.map((occ, idx) => {
              const style = STYLE_MAP[occ.slug] ?? FALLBACK_STYLE
              const wide = isWide(idx, occasions.length)
              // Placeholder gradient bg — replaced by real images via admin upload
              const placeholderBg = `https://placehold.co/800x400/0d0d0d/2a2a2a?text=${encodeURIComponent(occ.name)}`

              return (
                <Link
                  key={occ.id}
                  to={`/shop?occasion=${occ.slug}`}
                  className={`on-media group relative overflow-hidden border ${style.border} transition-all duration-500 aspect-[4/5] ${
                    wide ? 'lg:col-span-2 lg:aspect-auto lg:h-full lg:min-h-full' : ''
                  }`}
                >
                  {/* Background image */}
                  <img
                    src={occ.banner_media?.url || placeholderBg}
                    alt={occ.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-75 group-hover:opacity-90"
                  />

                  {/* Gradient overlay — lighter so images & gold tones show through */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

                  {/* Badge */}
                  {style.badge && (
                    <div className="absolute top-4 right-4 z-10">
                      <span className="bg-amber-500 text-black text-[9px] font-bold tracking-widest uppercase px-2.5 py-1">
                        {style.badge}
                      </span>
                    </div>
                  )}

                  {/* Content */}
                  <div className="absolute bottom-0 left-0 right-0 p-6 z-10">
                    <h3 className={`font-serif tracking-wider mb-1.5 transition-colors duration-300 group-hover:brightness-110 ${
                      wide ? 'text-3xl md:text-4xl' : 'text-2xl'
                    } ${style.accent}`}>
                      {occ.name}
                    </h3>
                    {occ.description && (
                      <p className="text-amber-50/85 text-xs tracking-widest group-hover:text-amber-50 transition-colors duration-300 leading-relaxed">
                        {occ.description}
                      </p>
                    )}
                    <div className="mt-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                      <span className="text-[10px] text-amber-400 tracking-[0.25em] uppercase font-medium">Shop Now</span>
                      <span className="text-amber-400">→</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
