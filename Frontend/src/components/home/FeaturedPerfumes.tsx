/**
 * Featured perfumes section
 */

import { ProductCard } from './ProductCard'
import type { Product } from '../../types'

interface FeaturedPerfumesProps {
  products: Product[]
  title?: string
  subtitle?: string
}

export function FeaturedPerfumes({ products, title = 'Featured', subtitle = 'Curated for the discerning' }: FeaturedPerfumesProps) {
  if (products.length === 0) return null

  return (
    <section className="py-24 px-6 lux-section">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest text-center mb-4">
          {title}
        </h2>
        <p className="text-amber-200/85 text-center tracking-widest text-sm mb-16">
          {subtitle}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
