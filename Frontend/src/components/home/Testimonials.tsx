/**
 * Testimonials section - luxury quotes
 */

import type { Testimonial } from '../../types'

interface TestimonialsProps {
  testimonials: Testimonial[]
}

export function Testimonials({ testimonials }: TestimonialsProps) {
  if (testimonials.length === 0) return null

  return (
    <section className="py-24 px-6 bg-black">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest text-center mb-4">
          Testimonials
        </h2>
        <p className="text-amber-200/70 text-center tracking-widest text-sm mb-16">
          What our clients say
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="p-8 bg-amber-950/20 border border-amber-900/20 backdrop-blur-sm hover:border-amber-700/30 transition-colors duration-300"
            >
              <p className="text-amber-200/90 italic text-lg leading-relaxed mb-6">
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
