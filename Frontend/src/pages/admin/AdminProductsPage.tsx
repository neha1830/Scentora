import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'
import {
  applyVariantPricingUpdate,
  emptyVariantRows,
  resolveSellingPrice,
  variantRowsFromApi,
  variantRowsToPayload,
  type AdminProductVariant,
  type VariantFormRow,
} from '../../config/productSizes'
import { ImageUploader } from '../../components/admin/ImageUploader'

interface AdminProduct {
  id: number
  name: string
  slug: string
  brand: string | null
  base_price: number | null
  concentration: string | null
  gender: string | null
  short_description: string | null
  description: string | null
  top_notes: string | null
  heart_notes: string | null
  base_notes: string | null
  longevity: string | null
  sillage: string | null
  is_featured: boolean
  is_active: boolean
  primary_media_url: string | null
  category_ids: number[]
  variants?: AdminProductVariant[]
}

interface AdminCategory { id: number; name: string }

const EMPTY: Omit<AdminProduct, 'id'> = {
  name: '', slug: '', brand: '', base_price: null,
  concentration: '', gender: '', short_description: '', description: '',
  top_notes: '', heart_notes: '', base_notes: '', longevity: '', sillage: '',
  is_featured: false, is_active: true, primary_media_url: '', category_ids: [],
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function Field({ label, value, onChange, required, type = 'text', placeholder }: {
  label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  required?: boolean; type?: string; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      <input type={type} value={value} onChange={onChange} required={required} placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all bg-white" />
    </div>
  )
}

function TextareaField({ label, value, onChange }: {
  label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      <textarea value={value} onChange={onChange} rows={3}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all resize-none bg-white" />
    </div>
  )
}

function VariantPricingTable({
  rows,
  onChange,
}: {
  rows: VariantFormRow[]
  onChange: (rows: VariantFormRow[]) => void
}) {
  const updateRow = (
    sizeMl: number,
    patch: Partial<VariantFormRow>,
    source?: 'actual' | 'selling' | 'discount',
  ) => {
    onChange(rows.map(r => {
      if (r.size_ml !== sizeMl) return r
      return source ? applyVariantPricingUpdate(r, patch, source) : { ...r, ...patch }
    }))
  }

  const inputClass =
    'w-full border border-gray-200 rounded px-2 py-1.5 text-sm text-gray-900 bg-white placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-400/40'

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        Sizes &amp; Pricing *
      </label>
      <p className="text-xs text-gray-500 mb-3">
        Enable each size you sell. Enter actual price, then selling price or discount % — the other fills automatically.
        If both are empty, actual price is used.
      </p>
      <div className="border border-gray-200 rounded-lg overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed text-sm">
          <colgroup>
            <col className="w-[4.5rem]" />
            <col className="w-[2.75rem]" />
            <col className="w-[22%]" />
            <col className="w-[22%]" />
            <col className="w-[22%]" />
            <col className="w-[5.5rem]" />
          </colgroup>
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left pl-3 pr-1 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Size</th>
              <th className="text-center px-1 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">On</th>
              <th className="text-left px-2 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actual (₹)</th>
              <th className="text-left px-2 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Selling (₹)</th>
              <th className="text-left px-2 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Discount %</th>
              <th className="text-right pl-2 pr-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Final</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map(row => {
              const finalPrice = row.enabled && row.actual_price.trim()
                ? resolveSellingPrice(Number(row.actual_price), row.selling_price, row.discount_percent)
                : null
              return (
                <tr key={row.size_ml} className={row.enabled ? 'bg-white' : 'bg-gray-50/50'}>
                  <td className="pl-3 pr-1 py-2 font-medium text-gray-800 whitespace-nowrap">{row.size_ml} ml</td>
                  <td className="px-1 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={e => updateRow(row.size_ml, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-amber-500"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={!row.enabled}
                      value={row.actual_price}
                      onChange={e => updateRow(row.size_ml, { actual_price: e.target.value }, 'actual')}
                      placeholder="0"
                      className={inputClass}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={!row.enabled}
                      value={row.selling_price}
                      onChange={e => updateRow(row.size_ml, { selling_price: e.target.value }, 'selling')}
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      disabled={!row.enabled}
                      value={row.discount_percent}
                      onChange={e => updateRow(row.size_ml, { discount_percent: e.target.value }, 'discount')}
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </td>
                  <td className="pl-2 pr-4 py-2 text-gray-700 font-medium whitespace-nowrap text-right">
                    {finalPrice != null ? `₹${finalPrice.toLocaleString('en-IN')}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AdminProduct | null>(null)
  const [form, setForm] = useState<Omit<AdminProduct, 'id'>>(EMPTY)
  const [variantRows, setVariantRows] = useState<VariantFormRow[]>(emptyVariantRows())
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' })
  const PER = 20

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), per_page: String(PER) })
      if (debouncedSearch) params.set('q', debouncedSearch)
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/products?${params}`, {
        headers: authHeaders(),
      })
      const data = await res.json()
      setProducts(data.products)
      setTotal(data.pagination.total)
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  useEffect(() => {
    if (searchParams.get('action') !== 'new') return
    setEditing(null)
    setForm(EMPTY)
    setVariantRows(emptyVariantRows())
    setFormError('')
    setShowForm(true)
    const next = new URLSearchParams(searchParams)
    next.delete('action')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/admin/categories`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(setCategories)
  }, [])

  const openNew = () => {
    setEditing(null)
    setForm(EMPTY)
    setVariantRows(emptyVariantRows())
    setFormError('')
    setShowForm(true)
  }
  const openEdit = (p: AdminProduct) => {
    setEditing(p)
    setForm({ ...p })
    setVariantRows(variantRowsFromApi(p.variants))
    setFormError('')
    setShowForm(true)
  }

  const setF = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    if (field === 'name' && !editing) {
      setForm(prev => ({ ...prev, name: val as string, slug: slugify(val as string) }))
    } else {
      setForm(prev => ({ ...prev, [field]: val }))
    }
  }

  const toggleCategory = (id: number) => {
    setForm(prev => ({
      ...prev,
      category_ids: prev.category_ids.includes(id)
        ? prev.category_ids.filter(c => c !== id)
        : [...prev.category_ids, id],
    }))
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')

    const variants = variantRowsToPayload(variantRows)
    if (!variants.length) {
      setFormError('Enable at least one size with an actual price.')
      return
    }

    setSaving(true)
    try {
      const url = editing
        ? `${APP_CONFIG.backendUrl}/api/admin/products/${editing.id}`
        : `${APP_CONFIG.backendUrl}/api/admin/products`
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ ...form, variants }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      setShowForm(false)
      fetchProducts()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error saving product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Deactivate this product?')) return
    await fetch(`${APP_CONFIG.backendUrl}/api/admin/products/${id}`, { method: 'DELETE', headers: authHeaders() })
    fetchProducts()
  }

  const pages = Math.max(1, Math.ceil(total / PER))

  return (
    <div className="max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total} total listings</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Product
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 mb-4 shadow-sm">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search products…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 bg-gray-50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {['Product', 'Brand', 'Price', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {p.primary_media_url ? (
                        <img src={p.primary_media_url} alt={p.name} className="w-10 h-10 object-cover rounded-lg border border-gray-100" />
                      ) : (
                        <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                          <span className="text-amber-400 text-xs font-bold">{p.name[0]}</span>
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{p.name}</p>
                        <p className="text-gray-400 text-xs font-mono">{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">{p.brand || <span className="text-gray-300">—</span>}</td>
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    {p.base_price != null ? (
                      <>
                        {(p.variants?.length ?? 0) > 1 && <span className="text-gray-400 font-normal text-xs mr-1">From</span>}
                        ₹{Number(p.base_price).toLocaleString('en-IN')}
                      </>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                        p.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${p.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                      {p.is_featured && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                          ★ Featured
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(p)} className="text-amber-600 hover:text-amber-700 text-sm font-medium transition-colors">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-600 text-sm font-medium transition-colors">
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-gray-400">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">Page {page} of {pages}</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30 transition-all"
              >
                ←
              </button>
              {Array.from({ length: Math.min(pages, 7) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${
                    p === page ? 'bg-amber-500 text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30 transition-all"
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 overflow-y-auto backdrop-blur-sm">
          <div className="min-h-screen px-4 py-8 flex items-start justify-center">
            <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl">
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">
                  {editing ? 'Edit Product' : 'New Product'}
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-all"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-5">
                {formError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                    {formError}
                  </div>
                )}

                {/* Image upload */}
                <ImageUploader
                  value={form.primary_media_url || ''}
                  onChange={url => setForm(prev => ({ ...prev, primary_media_url: url }))}
                  folder={`products/${form.slug || 'new'}`}
                />

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Name *" value={form.name} onChange={setF('name')} required />
                  <Field label="Slug *" value={form.slug} onChange={setF('slug')} required />
                </div>
                <Field label="Brand" value={form.brand || ''} onChange={setF('brand')} placeholder="e.g. Chanel" />

                <VariantPricingTable rows={variantRows} onChange={setVariantRows} />
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Concentration</label>
                    <select
                      value={form.concentration || ''} onChange={setF('concentration')}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 bg-white"
                    >
                      <option value="">— Select —</option>
                      {['Parfum', 'EDP', 'EDT', 'EDC', 'Attar', 'Gift Set'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Gender</label>
                    <select
                      value={form.gender || ''} onChange={setF('gender')}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 bg-white"
                    >
                      <option value="">— Select —</option>
                      {['Men', 'Women', 'Unisex'].map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <Field label="Short Description" value={form.short_description || ''} onChange={setF('short_description')} placeholder="One-line summary" />
                <TextareaField label="Full Description" value={form.description || ''} onChange={setF('description')} />
                <div className="grid grid-cols-3 gap-4">
                  <Field label="Top Notes" value={form.top_notes || ''} onChange={setF('top_notes')} placeholder="Rose, Bergamot" />
                  <Field label="Heart Notes" value={form.heart_notes || ''} onChange={setF('heart_notes')} placeholder="Jasmine, Oud" />
                  <Field label="Base Notes" value={form.base_notes || ''} onChange={setF('base_notes')} placeholder="Musk, Amber" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Longevity" value={form.longevity || ''} onChange={setF('longevity')} placeholder="8-10 hours" />
                  <Field label="Sillage" value={form.sillage || ''} onChange={setF('sillage')} placeholder="Moderate" />
                </div>

                {/* Categories */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCategory(c.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                          form.category_ids.includes(c.id)
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-amber-300'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="flex gap-6">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={form.is_active} onChange={setF('is_active')} className="w-4 h-4 accent-amber-500" />
                    <span className="text-sm text-gray-700 font-medium">Active</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={form.is_featured} onChange={setF('is_featured')} className="w-4 h-4 accent-amber-500" />
                    <span className="text-sm text-gray-700 font-medium">Featured</span>
                  </label>
                </div>

                <div className="flex gap-3 pt-2 border-t border-gray-100">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {saving ? 'Saving…' : editing ? 'Update Product' : 'Create Product'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-all"
                  >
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
