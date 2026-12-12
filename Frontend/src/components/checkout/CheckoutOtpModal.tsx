/**
 * GoKwik-style bottom-sheet OTP verification popup for checkout.
 */

import { useEffect, useRef, useState } from 'react'
import { APP_CONFIG } from '../../config/constants'

interface CheckoutOtpModalProps {
  open: boolean
  email: string
  maskedEmail?: string
  loading?: boolean
  verifying?: boolean
  error?: string
  resendCooldown?: number
  onClose: () => void
  onEditEmail: () => void
  onVerify: (otp: string) => void
  onResend: () => void
}

const OTP_LENGTH = 6

export function CheckoutOtpModal({
  open,
  email,
  maskedEmail,
  loading = false,
  verifying = false,
  error = '',
  resendCooldown = 0,
  onClose,
  onEditEmail,
  onVerify,
  onResend,
}: CheckoutOtpModalProps) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const submittedRef = useRef(false)

  useEffect(() => {
    if (open) {
      setDigits(Array(OTP_LENGTH).fill(''))
      submittedRef.current = false
      setTimeout(() => inputsRef.current[0]?.focus(), 150)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [open])

  const submitOtp = (code: string) => {
    if (submittedRef.current || verifying || code.length !== OTP_LENGTH) return
    submittedRef.current = true
    onVerify(code)
  }

  const otp = digits.join('')

  const setDigit = (index: number, value: string) => {
    const d = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = d
    setDigits(next)
    if (d && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus()
    }
    if (next.every(x => x) && next.join('').length === OTP_LENGTH) {
      submitOtp(next.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    const next = Array(OTP_LENGTH).fill('')
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i]
    setDigits(next)
    if (pasted.length === OTP_LENGTH) submitOtp(pasted)
    else inputsRef.current[pasted.length]?.focus()
  }

  useEffect(() => {
    if (!verifying && error) submittedRef.current = false
  }, [verifying, error])

  if (!open) return null

  const displayEmail = maskedEmail || email

  return (
    <>
      <div
        className="fixed inset-0 bg-black/75 z-[200] backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="fixed inset-x-0 bottom-0 z-[201] flex justify-center px-0 sm:px-4 pointer-events-none">
        <div
          className="pointer-events-auto w-full max-w-lg bg-stone-100 text-stone-900 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-slide-up overflow-hidden"
          role="dialog"
          aria-modal
          aria-labelledby="checkout-otp-title"
        >
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-stone-300" />
          </div>

          <div className="px-6 pt-2 pb-8">
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>

            <h2 id="checkout-otp-title" className="text-center font-serif text-xl text-stone-900">
              Verify email securely
            </h2>
            <p className="text-center text-stone-500 text-sm mt-1 flex items-center justify-center gap-1">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Your details are safe with us
            </p>

            <p className="text-center font-medium text-stone-800 mt-6 mb-2">Verify email address</p>
            <p className="text-center text-stone-500 text-sm">
              Enter OTP sent to{' '}
              <span className="text-stone-800 font-medium">{displayEmail}</span>
              {' '}
              <button type="button" onClick={onEditEmail} className="text-amber-700 font-medium hover:underline">
                Edit
              </button>
            </p>

            <div className="flex justify-center gap-2 sm:gap-3 mt-6" onPaste={handlePaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={el => { inputsRef.current[i] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  disabled={verifying}
                  onChange={e => setDigit(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  className="w-11 h-12 sm:w-12 sm:h-14 text-center text-lg font-semibold border-2 border-stone-200 rounded-xl bg-white focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:opacity-50"
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>

            {error && (
              <p className="text-center text-red-600 text-sm mt-4">{error}</p>
            )}

            <div className="text-center mt-5">
              {resendCooldown > 0 ? (
                <p className="text-stone-400 text-sm">
                  Resend OTP in {String(Math.floor(resendCooldown / 60)).padStart(2, '0')}:
                  {String(resendCooldown % 60).padStart(2, '0')}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    submittedRef.current = false
                    onResend()
                  }}
                  disabled={loading}
                  className="text-amber-700 text-sm font-medium hover:underline disabled:opacity-40"
                >
                  {loading ? 'Sending…' : 'Resend OTP'}
                </button>
              )}
            </div>

            {otp.length === OTP_LENGTH && (
              <button
                type="button"
                onClick={() => submitOtp(otp)}
                disabled={verifying}
                className="w-full mt-6 py-3.5 bg-stone-900 text-amber-50 text-sm tracking-[0.15em] uppercase font-medium rounded-lg hover:bg-stone-800 transition-colors disabled:opacity-50"
              >
                {verifying ? 'Verifying…' : 'Continue'}
              </button>
            )}

            <p className="text-center text-stone-400 text-xs mt-6 tracking-wide">
              Powered by {APP_CONFIG.name} Secure Checkout
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
