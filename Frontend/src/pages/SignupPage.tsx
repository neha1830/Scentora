import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES, APP_CONFIG } from '../config/constants'
import { firstAllowedAdminRoute } from '../config/adminPermissions'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputClass =
  'w-full bg-white border border-stone-300 text-stone-900 px-4 py-3 text-sm tracking-wide placeholder:text-stone-400 focus:outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900/10 transition-colors'

const labelClass = 'block text-stone-500 text-xs tracking-[0.15em] uppercase mb-2'

export default function SignupPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from || ROUTES.home

  const [form, setForm] = useState({
    email: '',
    password: '',
    confirm: '',
    firstName: '',
    lastName: '',
    phone: '',
  })
  const [otp, setOtp] = useState('')
  const [emailVerificationToken, setEmailVerificationToken] = useState<string | null>(null)
  const [otpSent, setOtpSent] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const setPhone = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10)
    setForm(prev => ({ ...prev, phone: digits }))
  }

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
    if (field === 'email') {
      setEmailVerificationToken(null)
      setOtpSent(false)
      setOtp('')
      setInfo('')
    }
  }

  const sendOtp = async () => {
    setError('')
    setInfo('')
    const email = form.email.trim().toLowerCase()
    if (!EMAIL_RE.test(email)) {
      setError('Enter a valid email address first.')
      return
    }
    setSendingOtp(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not send verification code')
      setOtpSent(true)
      setInfo('Verification code sent. Check your inbox.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code')
    } finally {
      setSendingOtp(false)
    }
  }

  const verifyOtp = async () => {
    setError('')
    setInfo('')
    const email = form.email.trim().toLowerCase()
    if (!otp.trim()) {
      setError('Enter the 6-digit code from your email.')
      return
    }
    setVerifyingOtp(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otp.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Verification failed')
      setEmailVerificationToken(data.email_verification_token)
      setInfo('Email verified successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setVerifyingOtp(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!emailVerificationToken) {
      setError('Please verify your email before creating an account.')
      return
    }
    if (!form.phone.trim() || form.phone.length !== 10) {
      setError('Enter a valid 10-digit phone number.')
      return
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      const newUser = await register(
        form.email,
        form.password,
        form.firstName,
        form.lastName,
        form.phone.trim(),
        emailVerificationToken,
      )
      navigate(
        newUser.has_admin_access ? firstAllowedAdminRoute(newUser) : from,
        { replace: true },
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-lux-bg pt-28 pb-12 px-4 flex flex-col items-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to={ROUTES.home}>
            <span className="font-serif text-3xl tracking-[0.25em] text-stone-950 uppercase">{APP_CONFIG.name}</span>
          </Link>
          <p className="text-stone-500 text-xs tracking-widest mt-2 uppercase">{APP_CONFIG.tagline}</p>
        </div>

        <div className="bg-white border border-stone-200 p-8 shadow-xl shadow-stone-900/5">
          <h1 className="font-serif text-2xl text-stone-950 tracking-wider mb-2 text-center">Create Account</h1>
          <p className="text-stone-600 text-sm text-center mb-8 tracking-wide">Join {APP_CONFIG.name} for exclusive access</p>

          {error && (
            <div className="mb-6 p-3 border border-red-200 bg-red-50 text-red-700 text-sm text-center tracking-wide">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-6 p-3 border border-green-200 bg-green-50 text-green-800 text-sm text-center tracking-wide">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>First Name</label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={set('firstName')}
                  placeholder="Ayesha"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Last Name</label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={set('lastName')}
                  placeholder="Khan"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                  required
                  placeholder="your@email.com"
                  className={`flex-1 min-w-0 ${inputClass}`}
                />
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={sendingOtp || !!emailVerificationToken}
                  className="shrink-0 px-3 py-3 border border-stone-900 bg-white text-stone-950 text-xs tracking-[0.12em] uppercase hover:bg-stone-900 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {emailVerificationToken ? 'Verified' : sendingOtp ? 'Sending…' : 'Verify Email'}
                </button>
              </div>
              {emailVerificationToken && (
                <p className="text-green-800 text-xs mt-2 tracking-wide">✓ Email verified</p>
              )}
            </div>

            {otpSent && !emailVerificationToken && (
              <div>
                <label className={labelClass}>Verification Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit code"
                    className={`flex-1 ${inputClass} tracking-[0.3em] placeholder:tracking-wide`}
                  />
                  <button
                    type="button"
                    onClick={verifyOtp}
                    disabled={verifyingOtp || otp.length !== 6}
                    className="shrink-0 px-4 py-3 border border-stone-900 bg-white text-stone-950 text-xs tracking-[0.12em] uppercase hover:bg-stone-900 hover:text-white transition-all disabled:opacity-40"
                  >
                    {verifyingOtp ? 'Checking…' : 'Confirm'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={sendingOtp}
                  className="text-stone-700 text-xs mt-2 underline hover:text-stone-950 transition-colors"
                >
                  Resend code
                </button>
              </div>
            )}

            <div>
              <label className={labelClass}>Phone</label>
              <input
                type="tel"
                inputMode="numeric"
                value={form.phone}
                onChange={setPhone}
                required
                maxLength={10}
                pattern="\d{10}"
                placeholder="10-digit mobile number"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Password</label>
              <input
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                placeholder="At least 8 characters"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Confirm Password</label>
              <input
                type="password"
                value={form.confirm}
                onChange={set('confirm')}
                required
                placeholder="••••••••"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !emailVerificationToken}
              className="w-full py-4 bg-stone-900 text-white tracking-[0.2em] text-sm uppercase hover:bg-stone-800 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-stone-700 text-sm mt-6">
            Already have an account?{' '}
            <Link to={ROUTES.login} state={{ from }} className="text-stone-950 font-medium underline hover:text-stone-700 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
