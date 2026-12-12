/**
 * Shop by Scent Family — dynamic, fetched from /api/categories/scent-families
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { APP_CONFIG } from '../../config/constants'

interface ScentFamily {
  id: number
  name: string
  slug: string
  description: string | null
  banner_media: { url: string } | null
}

// UI-only style map keyed by slug — add new slugs here as you expand
const STYLE_MAP: Record<string, { gradient: string; border: string; icon: string }> = {
  floral:   { gradient: 'from-rose-950 via-rose-900/60 to-black',    border: 'border-rose-800/40 hover:border-rose-500/60',   icon: '✿' },
  oriental: { gradient: 'from-amber-950 via-amber-900/60 to-black',  border: 'border-amber-800/40 hover:border-amber-500/60', icon: '✦' },
  woody:    { gradient: 'from-stone-900 via-stone-800/60 to-black',  border: 'border-stone-600/40 hover:border-stone-400/60', icon: '◈' },
  fresh:    { gradient: 'from-teal-950 via-teal-900/60 to-black',    border: 'border-teal-700/40 hover:border-teal-500/60',   icon: '◇' },
  citrus:   { gradient: 'from-yellow-950 via-yellow-900/60 to-black',border: 'border-yellow-700/40 hover:border-yellow-500/60',icon: '○' },
  aquatic:  { gradient: 'from-blue-950 via-blue-900/60 to-black',    border: 'border-blue-800/40 hover:border-blue-500/60',   icon: '◉' },
}

// Fallback style for any new scent family added from admin
const FALLBACK_STYLE = {
  gradient: 'from-neutral-900 via-neutral-800/60 to-black',
  border: 'border-neutral-700/40 hover:border-neutral-500/60',
  icon: '◆',
}

export function ScentFamilies({ eyebrow = 'Discover Your Signature', title = 'Shop by Scent Family' }: { eyebrow?: string; title?: string }) {
  const [families, setFamilies] = useState<ScentFamily[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/categories/scent-families`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.subcategories) setFamilies(data.subcategories)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (!loading && families.length === 0) return null

  return (
    <section className="py-24 px-6 lux-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-amber-400/90 text-xs tracking-[0.4em] uppercase mb-3">{eyebrow}</p>
          <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest mb-4">
            {title}
          </h2>
          <div className="w-12 h-px bg-amber-500/40 mx-auto" />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-neutral-900/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {families.map(family => {
              const style = STYLE_MAP[family.slug] ?? FALLBACK_STYLE
              return (
                <Link
                  key={family.id}
                  to={`/shop?scent=${family.slug}`}
                  className={`on-media group relative overflow-hidden border ${style.border} transition-all duration-500 aspect-[3/4] flex flex-col justify-end`}
                >
                  {/* Banner image if available */}
                  {family.banner_media?.url && (
                    <img
                      src={family.banner_media.url}
                      alt={family.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500"
                    />
                  )}

                  {/* Gradient — lighter so banner images stay visible */}
                  <div className={`absolute inset-0 bg-gradient-to-t ${style.gradient} opacity-65 group-hover:opacity-75 transition-opacity duration-500`} />

                  {/* Decorative icon */}
                  <div className="absolute top-5 left-0 right-0 flex justify-center">
                    <span className="text-3xl opacity-25 group-hover:opacity-45 transition-opacity duration-500 select-none text-amber-200">
                      {style.icon}
                    </span>
                  </div>

                  {/* Decorative ring */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-white/5 group-hover:border-white/10 transition-all duration-500 group-hover:scale-110" />

                  {/* Text */}
                  <div className="relative z-10 p-4">
                    <h3 className="font-serif text-lg text-white tracking-wider leading-tight">
                      {family.name}
                    </h3>
                    {family.description && (
                      <p className="text-amber-100/80 text-[11px] tracking-wide mt-1 leading-tight group-hover:text-amber-50 transition-colors duration-300">
                        {family.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                      <span className="text-[10px] text-amber-400 tracking-widest uppercase">Explore</span>
                      <span className="text-amber-400 text-xs">→</span>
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
