import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../config/constants'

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
      // Redirect admins straight to admin panel
      if (loggedInUser.is_admin) {
        navigate(ROUTES.admin, { replace: true })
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
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link to={ROUTES.home}>
            <span className="font-serif text-3xl tracking-[0.25em] text-amber-100">BZORA</span>
          </Link>
          <p className="text-amber-400/60 text-xs tracking-widest mt-1 uppercase">Luxury Fragrances</p>
        </div>

        <div className="border border-amber-400/20 bg-black/50 backdrop-blur-sm p-8">
          <h1 className="font-serif text-2xl text-amber-100 tracking-wider mb-2 text-center">Welcome Back</h1>
          <p className="text-amber-400/50 text-sm text-center mb-8 tracking-wide">Sign in to your account</p>

          {error && (
            <div className="mb-6 p-3 border border-red-500/40 bg-red-500/10 text-red-400 text-sm text-center tracking-wide">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>

            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-amber-400/10 border border-amber-400/50 text-amber-100 tracking-[0.2em] text-sm uppercase hover:bg-amber-400/20 hover:border-amber-400 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-amber-400/40 text-sm mt-6">
            Don't have an account?{' '}
            <Link to={ROUTES.signup} state={{ from }} className="text-amber-400 hover:text-amber-300 transition-colors">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
