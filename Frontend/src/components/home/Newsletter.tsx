/**
 * Newsletter signup section - connected to backend
 */

import { useState, type FormEvent } from 'react'
import { APP_CONFIG } from '../../config/constants'

export function Newsletter() {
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
    <section className="py-24 px-6 bg-gradient-to-b from-amber-950/20 to-black">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="font-serif text-4xl md:text-5xl text-amber-100 tracking-widest mb-4">
          Stay in Touch
        </h2>
        <p className="text-amber-200/70 tracking-widest text-sm mb-12">
          Join us for exclusive offers and new arrivals
        </p>

        {status === 'success' ? (
          <div className="py-8">
            <p className="text-amber-400 tracking-widest text-lg font-serif">Thank you.</p>
            <p className="text-amber-200/50 text-sm mt-2 tracking-widest">You are now part of the Bzora circle.</p>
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
              className="px-6 py-4 bg-black/50 border border-amber-900/40 text-amber-100 placeholder-amber-500/50 focus:outline-none focus:border-amber-500/60 transition-colors min-w-[280px] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="px-10 py-4 bg-amber-600/20 border border-amber-500/60 text-amber-100 tracking-widest text-sm uppercase hover:bg-amber-500/30 transition-all duration-300 disabled:opacity-50"
            >
              {status === 'loading' ? '...' : 'Subscribe'}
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
