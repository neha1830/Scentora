/**
 * Newsletter signup section - connected to backend
 */

import { useState, type FormEvent } from 'react'
import { APP_CONFIG } from '../../config/constants'

export function Newsletter({
  title = 'Stay in Touch',
  subtitle = 'Join us for exclusive offers and new arrivals',
  button = 'Subscribe',
}: { title?: string; subtitle?: string; button?: string }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong. Please try again.')
        setStatus('error')
      } else {
        setStatus('success')
        setEmail('')
      }
    } catch {
      setErrorMsg('Could not connect to server. Please try again.')
      setStatus('error')
    }
  }

  return (
    <section className="py-24 px-6 lux-section-alt">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest mb-4">
          {title}
        </h2>
        <p className="text-amber-200/85 tracking-widest text-sm mb-12">
          {subtitle}
        </p>

        {status === 'success' ? (
          <div className="py-8">
            <p className="text-amber-400 tracking-widest text-lg font-serif">Thank you.</p>
            <p className="text-amber-200/80 text-sm mt-2 tracking-widest">You are now part of the {APP_CONFIG.name} circle.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 justify-center">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              required
              disabled={status === 'loading'}
              className="px-6 py-4 bg-white border border-stone-300 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors min-w-[280px] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="px-10 py-4 bg-stone-900 text-white tracking-widest text-sm uppercase hover:bg-stone-800 transition-all duration-300 disabled:opacity-50"
            >
              {status === 'loading' ? '...' : button}
            </button>
          </form>
        )}

        {status === 'error' && (
          <p className="mt-4 text-red-400/80 text-sm tracking-wide">{errorMsg}</p>
        )}
      </div>
    </section>
  )
}
