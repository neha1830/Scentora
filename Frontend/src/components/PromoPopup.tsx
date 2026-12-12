/**
 * Welcome offer popup — mobile capture, then reveal promo code.
 * Shown once per session (sessionStorage).
 */
import { useState, useEffect, type FormEvent } from 'react'
import { APP_CONFIG } from '../config/constants'
import { useSite } from '../contexts/SiteContext'

const SESSION_KEY = 'balvarri_promo_dismissed'

export function PromoPopup() {
  const { block, ready, settings } = useSite()
  const promo = block('promo')
  const promoCode = String(promo?.extra?.code || 'BALVARRI10')
  const [visible, setVisible] = useState(false)
  const [mobile, setMobile] = useState('')
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!ready || !promo) return
    if (sessionStorage.getItem(SESSION_KEY)) return
    const timer = setTimeout(() => setVisible(true), 800)
    return () => clearTimeout(timer)
  }, [ready, promo])

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, '1')
    setVisible(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/promo/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      setStep('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(promoCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  if (!visible) return null

  return (
    <>
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] animate-fade-in"
        onClick={dismiss}
      />

      <div className="fixed inset-0 z-[201] flex items-center justify-center px-4 pointer-events-none">
        <div className="relative w-full max-w-md pointer-events-auto bg-[#fffcf8] border border-stone-200 shadow-2xl overflow-hidden animate-pop-in">

          <div className="h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

          <button
            onClick={dismiss}
            aria-label="Close"
            className="absolute top-4 right-4 text-amber-400/40 hover:text-amber-300 transition-colors z-10"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="px-8 py-10 text-center">
            {step === 'form' ? (
              <>
                <span className="inline-block px-3 py-1 border border-amber-500/40 text-amber-400 text-[10px] tracking-[0.3em] uppercase mb-6">
                  Welcome Offer
                </span>

                <h2 className="font-serif text-3xl md:text-4xl text-amber-50 tracking-widest leading-snug mb-3">
                  {promo?.title || '10% Off'}
                </h2>
                <p className="font-serif text-lg text-amber-200/70 tracking-wide mb-2">
                  {promo?.subtitle || 'Your Welcome Offer'}
                </p>
                <p className="text-amber-400/50 text-xs tracking-[0.2em] uppercase mb-8">
                  {promo?.body || 'Enter mobile to unlock · Sitewide'}
                </p>

                <form onSubmit={handleSubmit} className="text-left">
                  <label className="block text-amber-400/70 text-xs tracking-widest uppercase mb-2">
                    Mobile Number
                  </label>
                  <div className="flex gap-2 mb-4">
                    <span className="flex items-center px-3 py-3 bg-white border border-stone-300 text-stone-600 text-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder=""
                      required
                      className="flex-1 px-3 py-3 bg-white border border-stone-300 text-stone-900 text-sm placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  {error && (
                    <p className="text-red-400/80 text-xs mb-3 text-center">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading || mobile.length < 10}
                    className="w-full py-4 bg-stone-900 text-white tracking-[0.25em] text-sm uppercase hover:bg-stone-800 transition-all duration-300 mb-3 disabled:opacity-50"
                  >
                    {loading ? 'Please wait…' : String(promo?.extra?.button || 'Grab Offer')}
                  </button>
                </form>

                <button
                  onClick={dismiss}
                  className="w-full text-amber-400/40 text-xs tracking-widest uppercase hover:text-amber-400/70 transition-colors py-2"
                >
                  Maybe Later
                </button>
              </>
            ) : (
              <>
                <span className="inline-block px-3 py-1 border border-emerald-500/40 text-emerald-400 text-[10px] tracking-[0.3em] uppercase mb-6">
                  Your Code
                </span>

                <h2 className="font-serif text-2xl text-amber-50 tracking-widest mb-4">
                  {String(promo?.extra?.success_title || `Welcome to ${settings.site_name || APP_CONFIG.name}`)}
                </h2>

                <button
                  type="button"
                  onClick={copyCode}
                  aria-label="Copy promo code"
                  className="w-full flex items-center justify-between gap-3 py-4 px-4 mb-2 bg-amber-500/10 border border-dashed border-amber-500/50 text-amber-100 font-mono text-lg tracking-widest hover:bg-amber-500/20 transition-colors group"
                >
                  <span className="flex-1 text-center">{promoCode}</span>
                  <span className="flex-shrink-0 p-1.5 rounded border border-amber-500/30 text-amber-400/70 group-hover:text-amber-300 group-hover:border-amber-400/50 transition-colors">
                    {copied ? (
                      <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    )}
                  </span>
                </button>
                <p className="text-amber-400/50 text-[10px] tracking-widest uppercase mb-4">
                  {copied ? 'Copied to clipboard' : 'Tap to copy code'}
                </p>

                <p className="text-amber-200/75 text-sm leading-relaxed mb-8">
                  {String(promo?.extra?.success_text || 'Use this code at checkout.')}
                </p>

                <button
                  onClick={dismiss}
                  className="w-full py-4 bg-amber-500/15 border border-amber-500/50 text-amber-100 tracking-[0.25em] text-sm uppercase hover:bg-amber-500/25 hover:border-amber-400 transition-all duration-300"
                >
                  Start Shopping
                </button>
              </>
            )}
          </div>

          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-amber-500/5 blur-2xl pointer-events-none" />
        </div>
      </div>
    </>
  )
}
