import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES, APP_CONFIG } from '../config/constants'
import { firstAllowedAdminRoute } from '../config/adminPermissions'

const inputClass =
  'w-full bg-white border border-stone-300 text-stone-900 px-4 py-3 text-sm tracking-wide placeholder:text-stone-400 focus:outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900/10 transition-colors'

const labelClass = 'block text-stone-500 text-xs tracking-[0.15em] uppercase mb-2'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from || ROUTES.home

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedInUser = await login(email, password)
      if (loggedInUser.has_admin_access) {
        navigate(firstAllowedAdminRoute(loggedInUser), { replace: true })
      } else {
        navigate(from, { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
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
          <h1 className="font-serif text-2xl text-stone-950 tracking-wider mb-2 text-center">Welcome Back</h1>
          <p className="text-stone-600 text-sm text-center mb-8 tracking-wide">Sign in to your account</p>

          {error && (
            <div className="mb-6 p-3 border border-red-200 bg-red-50 text-red-700 text-sm text-center tracking-wide">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-stone-900 text-white tracking-[0.2em] text-sm uppercase hover:bg-stone-800 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-stone-200 text-center">
            <p className="text-stone-800 text-sm mb-3">New customer?</p>
            <Link
              to={ROUTES.signup}
              state={{ from }}
              className="inline-block w-full py-3.5 border border-stone-900 text-stone-950 text-center text-sm tracking-[0.2em] uppercase hover:bg-stone-900 hover:text-white transition-colors"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
