import { useEffect, useState, useCallback, useRef } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'
import { ImageUploader } from '../../components/admin/ImageUploader'
import {
  FIXED_SECTIONS,
  CATEGORIES_BY_SECTION,
  inferWizardFromCategory,
  slugify,
  sectionDisplayLabel,
  categoryDisplayLabel,
  subcategoryDisplayLabel,
  matchFixedSection,
  matchCategoryTier,
  matchSubcategoryTier,
} from '../../config/categoryPresets'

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

const FIELD =
  'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400'

const SELECT =
  'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400'

const NAV_TYPE_LABELS: Record<string, { label: string; hint: string; color: string }> = {
  dropdown: {
    label: 'Header link',
    hint: 'Shows in the top navigation bar (e.g. Shop, Gift Sets)',
    color: 'bg-blue-50 text-blue-700',
  },
  hidden: {
    label: 'Homepage / filter',
    hint: 'Used on the homepage or shop filters — not in the header menu',
    color: 'bg-gray-100 text-gray-700',
  },
  section: {
    label: 'Custom section',
    hint: 'A custom parent group you created in admin',
    color: 'bg-violet-50 text-violet-700',
  },
}

function ChevronDown() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function MultiSubcategoryField({
  id,
  label,
  values,
  onChange,
  draft,
  onDraftChange,
  options,
  optionalHint,
}: {
  id: string
  label: string
  values: string[]
  onChange: (v: string[]) => void
  draft: string
  onDraftChange: (v: string) => void
  options: string[]
  optionalHint?: boolean
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const addValue = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    if (values.some(v => v.toLowerCase() === trimmed.toLowerCase())) return
    onChange([...values, trimmed])
    onDraftChange('')
  }

  const removeValue = (v: string) => {
    onChange(values.filter(x => x !== v))
  }

  const availableOptions = options.filter(
    o => !values.some(v => v.toLowerCase() === o.toLowerCase()),
  )

  const visibleOptions = draft
    ? availableOptions.filter(o => o.toLowerCase().includes(draft.toLowerCase()))
    : availableOptions

  const openList = () => setOpen(true)

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (draft.trim()) addValue(draft)
    } else if (e.key === 'Backspace' && !draft && values.length > 0) {
      removeValue(values[values.length - 1])
    }
  }

  return (
    <div ref={rootRef}>
      <label className="block text-sm font-medium text-gray-800 mb-1.5">
        {label}
        {optionalHint && (
          <span className="text-gray-500 font-normal"> (optional)</span>
        )}
      </label>
      <div className="relative">
        <div
          className="flex flex-wrap items-center gap-1.5 min-h-[42px] border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus-within:ring-2 focus-within:ring-amber-400/30 focus-within:border-amber-400 pr-9 cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          {values.map(v => (
            <span
              key={v}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-gray-900 text-sm border border-amber-200"
            >
              {v}
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation()
                  removeValue(v)
                }}
                className="text-gray-500 hover:text-gray-800 leading-none"
                aria-label={`Remove ${v}`}
              >
                ×
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={e => {
              onDraftChange(e.target.value)
              setOpen(true)
            }}
            onFocus={openList}
            onKeyDown={onKeyDown}
            onBlur={() => {
              if (draft.trim()) addValue(draft)
            }}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-listbox`}
            placeholder={values.length === 0 ? 'Select or type subcategories…' : 'Add another…'}
            className="flex-1 min-w-[100px] border-0 outline-none text-sm text-gray-900 bg-transparent py-1 px-1 placeholder:text-gray-500"
          />
        </div>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            if (open) setOpen(false)
            else {
              openList()
              inputRef.current?.focus()
            }
          }}
          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-500 hover:text-gray-700"
          aria-label={`Show ${label} options`}
        >
          <ChevronDown />
        </button>
        {open && visibleOptions.length > 0 && (
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          >
            {visibleOptions.map(opt => (
              <li key={opt} role="option" aria-selected={values.includes(opt)}>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    addValue(opt)
                    inputRef.current?.focus()
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-gray-900 hover:bg-amber-50"
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function EditableSelectField({
  id,
  label,
  value,
  onChange,
  options,
  required,
  optionalHint,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  required?: boolean
  optionalHint?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) setFilter('')
  }, [open])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const openList = () => {
    setFilter('')
    setOpen(true)
  }

  const visibleOptions = filter
    ? options.filter(o => o.toLowerCase().includes(filter.toLowerCase()))
    : options

  const pickOption = (opt: string) => {
    onChange(opt)
    setFilter('')
    setOpen(false)
  }

  return (
    <div ref={rootRef}>
      <label className="block text-sm font-medium text-gray-800 mb-1.5">
        {label}
        {required && ' *'}
        {optionalHint && (
          <span className="text-gray-500 font-normal"> (optional)</span>
        )}
      </label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={e => {
            onChange(e.target.value)
            setFilter(e.target.value)
            setOpen(true)
          }}
          onFocus={openList}
          required={required}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          className={`${SELECT} pr-9`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => (open ? setOpen(false) : openList())}
          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-500 hover:text-gray-700"
          aria-label={`Show ${label} options`}
        >
          <ChevronDown />
        </button>
        {open && visibleOptions.length > 0 && (
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          >
            {visibleOptions.map(opt => (
              <li key={opt} role="option" aria-selected={opt === value}>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => pickOption(opt)}
                  className={`w-full px-3 py-2 text-left text-sm text-gray-900 hover:bg-amber-50 ${
                    opt === value ? 'bg-amber-50/60 font-medium' : ''
                  }`}
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AdminCategory | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [loadError, setLoadError] = useState('')

  const [parentInput, setParentInput] = useState('Header')
  const [categoryInput, setCategoryInput] = useState('Shop')
  const [subcategoryInputs, setSubcategoryInputs] = useState<string[]>([])
  const [subcategoryDraft, setSubcategoryDraft] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [description, setDescription] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)

  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' })

  const customSections = categories.filter(c => c.nav_type === 'section' && c.is_active)

  const parentOptions = [
    ...FIXED_SECTIONS.map(s => s.label),
    ...customSections.map(s => s.name),
  ]

  const fixedSection = matchFixedSection(parentInput)
  const categoryOptions = fixedSection
    ? CATEGORIES_BY_SECTION[fixedSection].map(c => c.label)
    : []
  const matchedTier = fixedSection ? matchCategoryTier(fixedSection, categoryInput) : null
  const subcategoryOptions = matchedTier?.subcategories.map(s => s.label) ?? []

  const fetchCats = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/categories`, { headers: authHeaders() })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(
          (data && typeof data === 'object' && 'error' in data && data.error) ||
            `Failed to load categories (${res.status})`,
        )
      }
      if (!Array.isArray(data)) throw new Error('Invalid response from server.')
      setCategories(data)
    } catch (err) {
      setLoadError(
        err instanceof Error && err.message === 'Load failed'
          ? 'Could not reach the server. Refresh the page or try again in a moment.'
          : err instanceof Error
            ? err.message
            : 'Failed to load categories.',
      )
      setCategories([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCats() }, [fetchCats])

  const onParentChange = (v: string) => {
    setParentInput(v)
    setSubcategoryInputs([])
    setSubcategoryDraft('')
  }

  const onCategoryChange = (v: string) => {
    setCategoryInput(v)
    setSubcategoryInputs([])
    setSubcategoryDraft('')
  }

  const resetWizard = () => {
    setParentInput('Header')
    setCategoryInput('Shop')
    setSubcategoryInputs([])
    setSubcategoryDraft('')
    setDisplayName('')
    setDescription('')
    setBannerUrl('')
    setSortOrder(0)
    setIsActive(true)
  }

  const openNew = () => {
    setEditing(null)
    resetWizard()
    setFormError('')
    setShowForm(true)
  }

  const openEdit = (c: AdminCategory) => {
    setEditing(c)
    const inferred = inferWizardFromCategory(c, categories)
    setParentInput(sectionDisplayLabel(inferred.sectionKey, customSections) || 'Header')
    setCategoryInput(
      categoryDisplayLabel(inferred.sectionKey, inferred.categoryId) || c.name,
    )
    setSubcategoryInputs(() => {
      const label = subcategoryDisplayLabel(
        inferred.sectionKey,
        inferred.categoryId,
        inferred.subcategoryId,
      )
      return label ? [label] : []
    })
    setSubcategoryDraft('')
    setDisplayName(c.name)
    setDescription(c.description || '')
    setBannerUrl(c.banner_media_url || '')
    setSortOrder(c.sort_order)
    setIsActive(c.is_active)
    setFormError('')
    setShowForm(true)
  }

  const apiCreate = async (payload: Record<string, unknown>) => {
    const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/categories`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed to save category')
    return data as AdminCategory
  }

  const apiUpdate = async (id: number, payload: Record<string, unknown>) => {
    const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/categories/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed to update category')
    return data as AdminCategory
  }

  const findBySlug = (slug: string) => categories.find(c => c.slug === slug && c.is_active)

  const resolveSectionId = async (): Promise<{ fixed: 'header' | 'homepage' } | { customId: number }> => {
    const name = parentInput.trim()
    if (!name) throw new Error('Enter a parent.')

    const fixed = matchFixedSection(name)
    if (fixed) return { fixed }

    const existing = customSections.find(s => s.name.toLowerCase() === name.toLowerCase())
    if (existing) return { customId: existing.id }

    const created = await apiCreate({
      name,
      slug: slugify(name),
      parent_id: null,
      nav_type: 'section',
      sort_order: 99,
      is_active: true,
    })
    return { customId: created.id }
  }

  const ensureMiddleTier = async (
    section: { fixed: 'header' | 'homepage' } | { customId: number },
  ): Promise<{ id: number; slug: string }> => {
    const catName = categoryInput.trim()
    if (!catName) throw new Error('Enter a category.')

    if ('fixed' in section) {
      const tier = matchCategoryTier(section.fixed, catName)
      if (tier) {
        const existing = findBySlug(tier.slug)
        if (existing) return { id: existing.id, slug: existing.slug }
        const created = await apiCreate({
          name: tier.defaultName,
          slug: tier.slug,
          parent_id: null,
          nav_type: tier.nav_type,
          nav_order: tier.nav_order ?? 99,
          sort_order: tier.sort_order,
          is_active: true,
        })
        return { id: created.id, slug: created.slug }
      }
      const slug = slugify(catName)
      const existing = findBySlug(slug)
      if (existing) return { id: existing.id, slug: existing.slug }
      const created = await apiCreate({
        name: catName,
        slug,
        parent_id: null,
        nav_type: section.fixed === 'header' ? 'dropdown' : 'hidden',
        nav_order: 99,
        sort_order: sortOrder,
        is_active: true,
      })
      return { id: created.id, slug: created.slug }
    }

    const slug = slugify(catName)
    const existing = findBySlug(slug)
    if (existing) return { id: existing.id, slug: existing.slug }
    const created = await apiCreate({
      name: catName,
      slug,
      parent_id: section.customId,
      nav_type: 'hidden',
      sort_order: sortOrder,
      is_active: true,
    })
    return { id: created.id, slug: created.slug }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      if (editing) {
        await apiUpdate(editing.id, {
          name: displayName,
          description: description || null,
          banner_media_url: bannerUrl || null,
          sort_order: sortOrder,
          is_active: isActive,
        })
      } else {
        const section = await resolveSectionId()
        const middle = await ensureMiddleTier(section)

        const pending = subcategoryDraft.trim()
        const allSubs = [...subcategoryInputs]
        if (pending && !allSubs.some(s => s.toLowerCase() === pending.toLowerCase())) {
          allSubs.push(pending)
        }

        if (allSubs.length === 0) {
          const tier = 'fixed' in section ? matchCategoryTier(section.fixed, categoryInput) : null
          await apiUpdate(middle.id, {
            name: displayName || tier?.defaultName || categoryInput.trim(),
            description: description || null,
            banner_media_url: bannerUrl || null,
            sort_order: sortOrder,
            is_active: isActive,
          })
        } else {
          for (let i = 0; i < allSubs.length; i++) {
            const subText = allSubs[i]
            let subSlug: string
            let subName: string
            let subSort = sortOrder + i

            if ('fixed' in section) {
              const tier = matchCategoryTier(section.fixed, categoryInput)
              const sub = tier ? matchSubcategoryTier(tier, subText) : null
              if (sub) {
                subSlug = sub.slug
                subName = allSubs.length === 1 && displayName ? displayName : sub.label
                subSort = sub.sort_order
              } else {
                subSlug = slugify(subText)
                subName = allSubs.length === 1 && displayName ? displayName : subText
              }
            } else {
              subSlug = slugify(subText)
              subName = allSubs.length === 1 && displayName ? displayName : subText
            }

            const existing = findBySlug(subSlug)
            if (existing) {
              if (existing.parent_id === middle.id) continue
              throw new Error(`Subcategory "${subSlug}" already exists.`)
            }

            await apiCreate({
              name: subName,
              slug: subSlug,
              parent_id: middle.id,
              nav_type: 'hidden',
              sort_order: subSort,
              is_active: isActive,
              description: description || null,
              banner_media_url: bannerUrl || null,
            })
          }
        }
      }

      setShowForm(false)
      await fetchCats()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error saving category'
      setFormError(
        msg === 'Load failed'
          ? 'Could not reach the server. Your changes may not have saved — try again.'
          : msg,
      )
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
  const visibleCategories = categories.filter(c => c.nav_type !== 'section')

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-600 text-sm mt-0.5">{visibleCategories.length} categories</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
        >
          + New Category
        </button>
      </div>

      {loadError && (
        <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 bg-gray-50 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {['Name', 'Slug', 'Parent', 'Where it shows', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {visibleCategories.map(c => {
                const typeInfo = NAV_TYPE_LABELS[c.nav_type || 'hidden'] || NAV_TYPE_LABELS.hidden
                return (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4 font-medium text-gray-900">{c.name}</td>
                    <td className="px-5 py-4 text-gray-600 font-mono text-xs">{c.slug}</td>
                    <td className="px-5 py-4 text-gray-700">{parentName(c.parent_id)}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium ${typeInfo.color}`}
                        title={typeInfo.hint}
                      >
                        {typeInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-medium ${c.is_active ? 'text-green-700' : 'text-red-600'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-3">
                        <button onClick={() => openEdit(c)} className="text-amber-700 hover:text-amber-800 text-sm font-medium">Edit</button>
                        <button onClick={() => handleDeactivate(c.id)} className="text-red-600 hover:text-red-700 text-sm font-medium">Deactivate</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 overflow-y-auto backdrop-blur-sm">
          <div className="min-h-screen px-4 py-8 flex items-start justify-center">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl">
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">{editing ? 'Edit Category' : 'New Category'}</h2>
                <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100">✕</button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
                )}

                {!editing && (
                  <>
                    <EditableSelectField
                      id="parent-options"
                      label="Parent"
                      value={parentInput}
                      onChange={onParentChange}
                      options={parentOptions}
                      required
                    />
                    <EditableSelectField
                      id="category-options"
                      label="Category"
                      value={categoryInput}
                      onChange={onCategoryChange}
                      options={categoryOptions}
                      required
                    />
                    <MultiSubcategoryField
                      id="subcategory-options"
                      label="Subcategory"
                      values={subcategoryInputs}
                      onChange={setSubcategoryInputs}
                      draft={subcategoryDraft}
                      onDraftChange={setSubcategoryDraft}
                      options={subcategoryOptions}
                      optionalHint
                    />
                  </>
                )}

                <ImageUploader
                  value={bannerUrl}
                  onChange={setBannerUrl}
                  folder={`categories/${displayName || 'new'}`}
                  label="Banner Image"
                />

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">Display name *</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    required
                    className={FIELD}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={2}
                    className={`${FIELD} resize-none`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-800 mb-1.5">Sort order</label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={e => setSortOrder(Number(e.target.value))}
                      className={FIELD}
                    />
                  </div>
                  <label className="flex items-center gap-2 self-end pb-2 cursor-pointer">
                    <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} className="w-4 h-4 accent-amber-600" />
                    <span className="text-sm text-gray-800">Active</span>
                  </label>
                </div>

                <div className="flex gap-3 pt-2 border-t border-gray-100">
                  <button type="submit" disabled={saving}
                    className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg disabled:opacity-50">
                    {saving ? 'Saving…' : editing ? 'Update' : 'Create Category'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)}
                    className="px-6 py-2.5 border border-gray-200 text-gray-800 text-sm rounded-lg hover:bg-gray-50">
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
