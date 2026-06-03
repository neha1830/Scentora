/**
 * Promotional popup — shown once per session to non-logged-in visitors.
 * Dismissed state is stored in sessionStorage so it won't reappear on refresh
 * within the same browser session, but will show again on a new session.
 */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../config/constants'

const SESSION_KEY = 'bzora_promo_dismissed'

export function PromoPopup() {
  const { user, isLoading } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Wait until auth has resolved, then show only for guests who haven't dismissed
    if (isLoading) return
    if (user) return
    if (sessionStorage.getItem(SESSION_KEY)) return

    // Small delay so the page settles before the popup appears
    const timer = setTimeout(() => setVisible(true), 800)
    return () => clearTimeout(timer)
  }, [isLoading, user])

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, '1')
    setVisible(false)
  }

  const handleLogin = () => {
    dismiss()
    navigate(ROUTES.login)
  }

  if (!visible) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] animate-fade-in"
        onClick={dismiss}
      />

      {/* Card */}
      <div className="fixed inset-0 z-[201] flex items-center justify-center px-4 pointer-events-none">
        <div className="relative w-full max-w-md pointer-events-auto bg-neutral-950 border border-amber-500/30 shadow-2xl overflow-hidden animate-pop-in">

          {/* Top gold accent bar */}
          <div className="h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

          {/* Close button */}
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
            {/* Badge */}
            <span className="inline-block px-3 py-1 border border-amber-500/40 text-amber-400 text-[10px] tracking-[0.3em] uppercase mb-6">
              Exclusive Offer
            </span>

            {/* Headline */}
            <h2 className="font-serif text-3xl md:text-4xl text-amber-50 tracking-widest leading-snug mb-3">
              25% Off
            </h2>
            <p className="font-serif text-lg text-amber-200/70 tracking-wide mb-2">
              Your First Order
            </p>
            <p className="text-amber-400/50 text-xs tracking-[0.2em] uppercase mb-8">
              Sitewide · All Fragrances
            </p>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-8">
              <div className="flex-1 h-px bg-amber-900/30" />
              <span className="text-amber-500/40 text-xs tracking-widest">sign in to unlock</span>
              <div className="flex-1 h-px bg-amber-900/30" />
            </div>

            {/* CTA */}
            <button
              onClick={handleLogin}
              className="w-full py-4 bg-amber-500/15 border border-amber-500/50 text-amber-100 tracking-[0.25em] text-sm uppercase hover:bg-amber-500/25 hover:border-amber-400 transition-all duration-300 mb-3"
            >
              Proceed to Login
            </button>
            <button
              onClick={dismiss}
              className="w-full text-amber-400/40 text-xs tracking-widest uppercase hover:text-amber-400/70 transition-colors py-2"
            >
              Maybe Later
            </button>
          </div>

          {/* Bottom subtle glow */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-amber-500/5 blur-2xl pointer-events-none" />
        </div>
      </div>
    </>
  )
}
