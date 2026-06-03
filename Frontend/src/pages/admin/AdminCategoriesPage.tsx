import { useEffect, useState, useCallback } from 'react'
import type { FormEvent } from 'react'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'
import { ImageUploader } from '../../components/admin/ImageUploader'

interface AdminCategory {
  id: number
  name: string
  slug: string
  description: string | null
  parent_id: number | null
  sort_order: number
  is_active: boolean
  nav_type: string | null
  nav_order: number | null
  banner_media_url: string | null
}

const EMPTY: Omit<AdminCategory, 'id'> = {
  name: '', slug: '', description: '', parent_id: null,
  sort_order: 0, is_active: true, nav_type: 'dropdown', nav_order: 99, banner_media_url: '',
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const NAV_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  dropdown: { label: 'Dropdown', color: 'bg-blue-50 text-blue-700' },
  brands: { label: 'Brands Mega-Menu', color: 'bg-purple-50 text-purple-700' },
  hidden: { label: 'Hidden', color: 'bg-gray-100 text-gray-500' },
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AdminCategory | null>(null)
  const [form, setForm] = useState<Omit<AdminCategory, 'id'>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' })

  const fetchCats = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/categories`, { headers: authHeaders() })
      const data = await res.json()
      setCategories(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCats() }, [fetchCats])

  const openNew = () => { setEditing(null); setForm(EMPTY); setFormError(''); setShowForm(true) }
  const openEdit = (c: AdminCategory) => { setEditing(c); setForm({ ...c }); setFormError(''); setShowForm(true) }

  const setF = (field: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    if (field === 'name' && !editing) {
      setForm(prev => ({ ...prev, name: val as string, slug: slugify(val as string) }))
    } else {
      setForm(prev => ({ ...prev, [field]: val }))
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      const url = editing
        ? `${APP_CONFIG.backendUrl}/api/admin/categories/${editing.id}`
        : `${APP_CONFIG.backendUrl}/api/admin/categories`
      const payload = {
        ...form,
        sort_order: Number(form.sort_order),
        nav_order: form.nav_order ? Number(form.nav_order) : null,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      }
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      setShowForm(false)
      fetchCats()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error saving category')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async (id: number) => {
    if (!confirm('Deactivate this category?')) return
    await fetch(`${APP_CONFIG.backendUrl}/api/admin/categories/${id}`, { method: 'DELETE', headers: authHeaders() })
    fetchCats()
  }

  const parentName = (id: number | null) => id ? (categories.find(c => c.id === id)?.name || `#${id}`) : '—'

  // Group into sections for better overview
  const topLevel = categories.filter(c => c.parent_id === null)
  const children = categories.filter(c => c.parent_id !== null)

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-500 text-sm mt-0.5">{categories.length} total · {topLevel.length} nav sections</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Category
        </button>
      </div>

      {/* Nav sections overview */}
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mb-5">
        <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider mb-3">Header Navigation Sections (ordered)</p>
        <div className="flex flex-wrap gap-2">
          {[...topLevel]
            .sort((a, b) => (a.nav_order ?? 99) - (b.nav_order ?? 99))
            .map(c => {
              const typeInfo = NAV_TYPE_LABELS[c.nav_type || 'dropdown'] || NAV_TYPE_LABELS.dropdown
              return (
                <div key={c.id} className="flex items-center gap-2 bg-white border border-amber-100 rounded-lg px-3 py-1.5">
                  <span className="text-xs font-medium text-gray-700">#{c.nav_order ?? '—'}</span>
                  <span className="font-medium text-sm text-gray-900">{c.name}</span>
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${typeInfo.color}`}>{typeInfo.label}</span>
                </div>
              )
            })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 bg-gray-50 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {['Category', 'Slug', 'Parent', 'Nav Type', 'Nav Order', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {categories.map(c => {
                const typeInfo = NAV_TYPE_LABELS[c.nav_type || 'dropdown'] || NAV_TYPE_LABELS.dropdown
                return (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {c.banner_media_url ? (
                          <img src={c.banner_media_url} alt={c.name} className="w-9 h-9 object-cover rounded-lg border border-gray-100" />
                        ) : (
                          <div className="w-9 h-9 bg-amber-50 rounded-lg flex items-center justify-center">
                            <span className="text-amber-500 text-xs font-bold">{c.name[0]}</span>
                          </div>
                        )}
                        <p className="font-medium text-gray-900">{c.name}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400 font-mono text-xs">{c.slug}</td>
                    <td className="px-5 py-4 text-gray-500 text-sm">{parentName(c.parent_id)}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${typeInfo.color}`}>
                        {typeInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-sm">{c.nav_order ?? '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                        c.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${c.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-3">
                        <button onClick={() => openEdit(c)} className="text-amber-600 hover:text-amber-700 text-sm font-medium transition-colors">Edit</button>
                        <button onClick={() => handleDeactivate(c.id)} className="text-red-400 hover:text-red-600 text-sm font-medium transition-colors">Deactivate</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-gray-400">No categories found.</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Children summary */}
          {children.length > 0 && (
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-400">{children.length} sub-categories (hidden from nav)</p>
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 overflow-y-auto backdrop-blur-sm">
          <div className="min-h-screen px-4 py-8 flex items-start justify-center">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl">
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">
                  {editing ? 'Edit Category' : 'New Category'}
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-all"
                >✕</button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{formError}</div>
                )}

                {/* Banner image upload */}
                <ImageUploader
                  value={form.banner_media_url || ''}
                  onChange={url => setForm(prev => ({ ...prev, banner_media_url: url }))}
                  folder={`categories/${form.slug || 'new'}`}
                  label="Banner Image"
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Name *</label>
                    <input type="text" value={form.name} onChange={setF('name')} required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Slug *</label>
                    <input type="text" value={form.slug} onChange={setF('slug')} required
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                  <textarea value={form.description || ''} onChange={setF('description')} rows={2}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all resize-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Parent Category</label>
                    <select value={form.parent_id ?? ''} onChange={setF('parent_id')}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 bg-white">
                      <option value="">— None (top-level) —</option>
                      {categories.filter(c => !editing || c.id !== editing.id).map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Sort Order</label>
                    <input type="number" value={form.sort_order} onChange={setF('sort_order')}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Nav Type</label>
                    <select value={form.nav_type || 'dropdown'} onChange={setF('nav_type')}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 bg-white">
                      <option value="dropdown">Dropdown</option>
                      <option value="brands">Brands Mega-Menu</option>
                      <option value="hidden">Hidden from Nav</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Nav Order</label>
                    <input type="number" value={form.nav_order ?? ''} onChange={setF('nav_order')} placeholder="1–99"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all" />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={form.is_active} onChange={setF('is_active')} className="w-4 h-4 accent-amber-500" />
                  <span className="text-sm text-gray-700 font-medium">Active</span>
                </label>

                <div className="flex gap-3 pt-2 border-t border-gray-100">
                  <button type="submit" disabled={saving}
                    className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 shadow-sm">
                    {saving ? 'Saving…' : editing ? 'Update Category' : 'Create Category'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)}
                    className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-all">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
