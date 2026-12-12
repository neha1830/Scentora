/**
 * New arrivals section
 */

import { ProductCard } from './ProductCard'
import type { Product } from '../../types'

interface NewArrivalsProps {
  products: Product[]
  title?: string
  subtitle?: string
}

export function NewArrivals({ products, title = 'New Arrivals', subtitle = 'The latest from our atelier' }: NewArrivalsProps) {
  if (products.length === 0) return null

  return (
    <section id="collections" className="py-24 px-6 lux-section-alt">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest text-center mb-4">
          {title}
        </h2>
        <p className="text-amber-200/85 text-center tracking-widest text-sm mb-16">
          {subtitle}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
