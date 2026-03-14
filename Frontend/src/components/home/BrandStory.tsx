/**
 * Brand story section - elegant minimal
 */

interface BrandStoryProps {
  title?: string
  subtitle?: string
  body?: string
  imageUrl?: string
}

export function BrandStory({
  title = 'Our Story',
  subtitle = 'Crafted with passion since the beginning',
  body = 'Scentora embodies the essence of luxury perfumery. Each fragrance is a journey through the finest ingredients, blended with artistry and dedication. Inspired by the timeless elegance of Dior, Chanel, and the rich traditions of Arabian perfumery.',
  imageUrl,
}: BrandStoryProps) {
  return (
    <section className="py-24 px-6 bg-gradient-to-b from-black to-amber-950/10">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div>
          <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest mb-4">
            {title}
          </h2>
          <p className="text-amber-500/90 text-sm tracking-widest uppercase mb-6">
            {subtitle}
          </p>
          <p className="text-amber-200/80 leading-relaxed text-lg">
            {body}
          </p>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden border border-amber-900/30">
          <img
            src={imageUrl || '/brand-story.jpg'}
            alt="Brand story"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-amber-900/5" />
        </div>
      </div>
    </section>
  )
}
