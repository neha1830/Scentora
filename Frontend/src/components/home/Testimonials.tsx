/**
 * Testimonials section - luxury quotes
 */

import type { Testimonial } from '../../types'

interface TestimonialsProps {
  testimonials: Testimonial[]
}

export function Testimonials({ testimonials, title = 'Testimonials', subtitle = 'What our clients say' }: TestimonialsProps & { title?: string; subtitle?: string }) {
  if (testimonials.length === 0) return null

  return (
    <section className="py-24 px-6 lux-section">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest text-center mb-4">
          {title}
        </h2>
        <p className="text-amber-200/85 text-center tracking-widest text-sm mb-16">
          {subtitle}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="p-8 bg-lux-surface border border-amber-700/25 backdrop-blur-sm hover:border-amber-500/40 transition-colors duration-300"
            >
              <p className="text-amber-100 italic text-lg leading-relaxed mb-6">
                "{t.text}"
              </p>
              <cite className="not-italic font-serif text-amber-100">
                — {t.customer_name}
              </cite>
              {t.rating != null && (
                <div className="mt-2 text-amber-400 text-sm">
                  {'★'.repeat(t.rating)}
                </div>
              )}
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}
