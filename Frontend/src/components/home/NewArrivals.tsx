/**
 * New arrivals section
 */

import { ProductCard } from './ProductCard'
import type { Product } from '../../types'

interface NewArrivalsProps {
  products: Product[]
}

export function NewArrivals({ products }: NewArrivalsProps) {
  if (products.length === 0) return null

  return (
    <section id="collections" className="py-24 px-6 bg-gradient-to-b from-amber-950/10 to-black">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest text-center mb-4">
          New Arrivals
        </h2>
        <p className="text-amber-200/70 text-center tracking-widest text-sm mb-16">
          The latest from our atelier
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
