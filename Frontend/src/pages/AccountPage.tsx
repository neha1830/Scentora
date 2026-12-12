import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../config/constants'

export default function AccountPage() {
  const { user, isLoading, logout, updateProfile } = useAuth()

  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  })
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-lux-bg flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return <Navigate to={ROUTES.login} state={{ from: ROUTES.account }} replace />

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setMsg('')
    setError('')
    setSaving(true)
    try {
      const updates: Record<string, string> = { ...form }
      if (password) updates.password = password
      await updateProfile(updates)
      setMsg('Profile updated successfully.')
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-lux-bg pt-24 pb-16 px-4">
      <div className="max-w-lg mx-auto">
        <h1 className="font-serif text-3xl text-amber-100 tracking-widest mb-2">My Account</h1>
        <p className="text-amber-400/50 text-sm tracking-wide mb-10">{user.email}</p>

        {msg && (
          <div className="mb-6 p-3 border border-green-500/40 bg-green-500/10 text-green-400 text-sm tracking-wide">
            {msg}
          </div>
        )}
        {error && (
          <div className="mb-6 p-3 border border-red-500/40 bg-red-500/10 text-red-400 text-sm tracking-wide">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">First Name</label>
              <input
                type="text"
                value={form.first_name}
                onChange={set('first_name')}
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>
            <div>
              <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Last Name</label>
              <input
                type="text"
                value={form.last_name}
                onChange={set('last_name')}
                className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide focus:outline-none focus:border-amber-400/70 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              maxLength={20}
              placeholder="e.g. 9876543210"
              className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide focus:outline-none focus:border-amber-400/70 transition-colors"
            />
          </div>

          <div>
            <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">
              New Password <span className="normal-case text-amber-400/30">(leave blank to keep current)</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-amber-400/10 border border-amber-400/50 text-amber-100 tracking-[0.2em] text-sm uppercase hover:bg-amber-400/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-6 py-3 border border-red-500/30 text-red-400/70 text-sm tracking-[0.15em] uppercase hover:border-red-500/60 hover:text-red-400 transition-all duration-300"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
