import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../config/constants'

export default function SignupPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from || ROUTES.home

  const [form, setForm] = useState({ email: '', password: '', confirm: '', firstName: '', lastName: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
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
      const newUser = await register(form.email, form.password, form.firstName, form.lastName)
      navigate(newUser.is_admin ? ROUTES.admin : from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link to={ROUTES.home}>
            <span className="font-serif text-3xl tracking-[0.25em] text-amber-100">BZORA</span>
          </Link>
          <p className="text-amber-400/60 text-xs tracking-widest mt-1 uppercase">Luxury Fragrances</p>
        </div>

        <div className="border border-amber-400/20 bg-black/50 backdrop-blur-sm p-8">
          <h1 className="font-serif text-2xl text-amber-100 tracking-wider mb-2 text-center">Create Account</h1>
          <p className="text-amber-400/50 text-sm text-center mb-8 tracking-wide">Join Bzora for exclusive access</p>

          {error && (
            <div className="mb-6 p-3 border border-red-500/40 bg-red-500/10 text-red-400 text-sm text-center tracking-wide">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">First Name</label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={set('firstName')}
                  placeholder="Ayesha"
                  className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
                />
              </div>
              <div>
                <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Last Name</label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={set('lastName')}
                  placeholder="Khan"
                  className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                required
                placeholder="your@email.com"
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>

            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                placeholder="At least 8 characters"
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>

            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Confirm Password</label>
              <input
                type="password"
                value={form.confirm}
                onChange={set('confirm')}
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
              {loading ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-amber-400/40 text-sm mt-6">
            Already have an account?{' '}
            <Link to={ROUTES.login} className="text-amber-400 hover:text-amber-300 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
