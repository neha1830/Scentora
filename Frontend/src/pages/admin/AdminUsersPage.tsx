import { useEffect, useState, useCallback } from 'react'
import { getToken, useAuth } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'
import { ADMIN_PERMISSIONS, formatAccessLabel, type AdminPermission } from '../../config/adminPermissions'

interface AdminUser {
  id: number
  email: string
  name: string | null
  first_name: string | null
  last_name: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  pincode: string | null
  orders_count: number
  is_active: boolean
  is_admin: boolean
  admin_permissions: string[]
  email_verified: boolean
  created_at: string | null
}

type AccessMode = 'customer' | 'partial' | 'full'

function formatAddress(u: AdminUser): string {
  const parts: string[] = []
  if (u.address?.trim()) parts.push(u.address.trim())
  const cityLine = [u.city, u.state, u.pincode].filter(Boolean).join(', ')
  if (cityLine) parts.push(cityLine)
  return parts.length ? parts.join(' · ') : '—'
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function accessModeFromUser(u: AdminUser): AccessMode {
  if (u.is_admin) return 'full'
  if (u.admin_permissions?.length) return 'partial'
  return 'customer'
}

export default function AdminUsersPage() {
  const { user: currentUser, isAdmin: isFullAdmin } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [accessMode, setAccessMode] = useState<AccessMode>('customer')
  const [selectedPerms, setSelectedPerms] = useState<AdminPermission[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` })
  const PER = 20

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), per_page: String(PER) })
      if (search.trim()) params.set('q', search.trim())
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/users?${params}`, {
        headers: authHeaders(),
      })
      const data = await res.json()
      setUsers(data.users)
      setTotal(data.pagination.total)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const openAccessEditor = (u: AdminUser) => {
    setEditing(u)
    setAccessMode(accessModeFromUser(u))
    setSelectedPerms((u.admin_permissions ?? []) as AdminPermission[])
    setSaveError('')
    setShowDeleteConfirm(false)
  }

  const togglePerm = (perm: AdminPermission) => {
    setSelectedPerms(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm],
    )
  }

  const deleteUser = async () => {
    if (!editing) return
    setDeleting(true)
    setSaveError('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/users/${editing.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not delete user')
      setUsers(prev => prev.filter(u => u.id !== editing.id))
      setTotal(t => Math.max(0, t - 1))
      setEditing(null)
      setShowDeleteConfirm(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not delete user')
    } finally {
      setDeleting(false)
    }
  }

  const saveAccess = async () => {
    if (!editing) return
    setSaving(true)
    setSaveError('')
    try {
      const body =
        accessMode === 'full'
          ? { is_admin: true, admin_permissions: [] }
          : accessMode === 'partial'
            ? { is_admin: false, admin_permissions: selectedPerms }
            : { is_admin: false, admin_permissions: [] }

      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/users/${editing.id}/access`, {
        method: 'PATCH',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update access')
      setUsers(prev => prev.map(u => (u.id === editing.id ? { ...u, ...data } : u)))
      setEditing(null)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not update access')
    } finally {
      setSaving(false)
    }
  }

  const pages = Math.max(1, Math.ceil(total / PER))

  return (
    <div className="max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total} registered accounts</p>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 mb-4 shadow-sm">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search name, email, phone…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400"
          />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 bg-gray-50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[1050px]">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Name', 'Email', 'Phone', 'Access', 'Address', 'Orders', 'Joined', ''].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4 font-medium text-gray-900 whitespace-nowrap">
                      {u.name || '—'}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      <div>{u.email}</div>
                      {!u.email_verified && (
                        <span className="text-xs text-amber-600">Unverified</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                      {u.phone || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        u.is_admin
                          ? 'bg-purple-100 text-purple-700'
                          : u.admin_permissions?.length
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                      }`}>
                        {formatAccessLabel(u)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600 max-w-xs">
                      <span className="line-clamp-2" title={formatAddress(u)}>
                        {formatAddress(u)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-700">{u.orders_count}</td>
                    <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      {u.id !== currentUser?.id && (
                        <button
                          onClick={() => openAccessEditor(u)}
                          className="text-amber-700 hover:text-amber-900 text-xs font-medium uppercase tracking-wide"
                        >
                          Manage
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-16 text-center text-gray-400">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">Page {page} of {pages}</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30"
              >
                ←
              </button>
              <button
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30"
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Manage access</h2>
            <p className="text-sm text-gray-500 mb-5">{editing.email}</p>

            {saveError && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg">{saveError}</div>
            )}

            <div className="space-y-3 mb-5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="access"
                  checked={accessMode === 'customer'}
                  onChange={() => setAccessMode('customer')}
                  className="text-amber-500"
                />
                <span className="text-sm text-gray-700">Customer only (no admin access)</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="access"
                  checked={accessMode === 'partial'}
                  onChange={() => setAccessMode('partial')}
                  className="text-amber-500"
                />
                <span className="text-sm text-gray-700">Partial admin access</span>
              </label>

              {accessMode === 'partial' && (
                <div className="ml-7 border border-gray-200 rounded-lg p-3 space-y-2">
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Select sections</p>
                  {ADMIN_PERMISSIONS.map(p => (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.id)}
                        onChange={() => togglePerm(p.id)}
                        className="rounded text-amber-500"
                      />
                      <span className="text-sm text-gray-700">{p.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {isFullAdmin && (
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="access"
                    checked={accessMode === 'full'}
                    onChange={() => setAccessMode('full')}
                    className="text-amber-500"
                  />
                  <span className="text-sm text-gray-700">Full admin (all sections)</span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-gray-100">
              <div>
                {!showDeleteConfirm ? (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    Delete user
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-red-600">Delete permanently?</span>
                    <button
                      onClick={deleteUser}
                      disabled={deleting}
                      className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting ? 'Deleting…' : 'Yes, delete'}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditing(null); setShowDeleteConfirm(false) }}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={saveAccess}
                  disabled={saving || (accessMode === 'partial' && selectedPerms.length === 0)}
                  className="px-4 py-2 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save access'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
