/**
 * Newsletter signup section - gold accent
 */

import { useState } from 'react'

export function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    // TODO: Connect to backend API
    setTimeout(() => setStatus('success'), 1000)
  }

  return (
    <section className="py-24 px-6 bg-gradient-to-b from-amber-950/20 to-black">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest mb-4">
          Stay in Touch
        </h2>
        <p className="text-amber-200/70 tracking-widest text-sm mb-12">
          Join us for exclusive offers and new arrivals
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 justify-center">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            required
            className="px-6 py-4 bg-black/50 border border-amber-900/40 text-amber-100 placeholder-amber-500/50 focus:outline-none focus:border-amber-500/60 transition-colors min-w-[280px]"
          />
          <button
            type="submit"
            disabled={status === 'loading'}
            className="px-10 py-4 bg-amber-600/20 border border-amber-500/60 text-amber-100 tracking-widest text-sm uppercase hover:bg-amber-500/30 transition-all duration-300 disabled:opacity-50"
          >
            {status === 'loading' ? '...' : 'Subscribe'}
          </button>
        </form>
        {status === 'success' && (
          <p className="mt-4 text-amber-400 text-sm">Thank you for subscribing.</p>
        )}
      </div>
    </section>
  )
}
