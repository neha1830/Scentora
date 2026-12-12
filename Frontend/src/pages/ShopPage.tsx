/**
 * Shop page — server-side search, filtering, sorting with left sidebar
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { APP_CONFIG } from '../config/constants'
import { ProductCard } from '../components/home/ProductCard'
import type { Product, Pagination } from '../types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface NavCategory { id: number; name: string; slug: string; subcategories?: NavCategory[] }
interface FilterOptions {
  concentrations: string[]
  genders: string[]
  brands: string[]
  price_min: number
  price_max: number
}

const SORT_OPTIONS = [
  { value: 'name',       label: 'Name A–Z' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'popular',    label: 'Most Popular' },
]

// ---------------------------------------------------------------------------
// Collapsible sidebar section (outer accordion)
// ---------------------------------------------------------------------------
function FilterSection({ title, activeCount, children }: {
  title: string; activeCount?: number; children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-b border-amber-900/20 py-4">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between group"
      >
        <span className="flex items-center gap-2">
          <span className="text-amber-100/90 text-sm font-medium tracking-wide">{title}</span>
          {!!activeCount && (
            <span className="bg-amber-500 text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </span>
        <svg
          className={`w-4 h-4 text-amber-500/60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Flat checkbox row
// ---------------------------------------------------------------------------
function CheckRow({ label, checked, onChange: handleChange, indent }: {
  label: string; checked: boolean; onChange: () => void; indent?: boolean
}) {
  return (
    <label
      className={`flex items-center gap-2.5 py-1.5 cursor-pointer group ${indent ? 'pl-4' : ''}`}
      onClick={handleChange}
    >
      <span className={`w-4 h-4 border flex-shrink-0 flex items-center justify-center transition-colors ${
        checked ? 'bg-amber-500 border-amber-500' : 'border-amber-700/40 group-hover:border-amber-500/60'
      }`}>
        {checked && (
          <svg className="w-2.5 h-2.5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </span>
      <span className={`text-sm tracking-wide transition-colors ${
        checked ? 'text-amber-200' : 'text-amber-100/75 group-hover:text-amber-50'
      }`}>{label}</span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Category row with optional collapsible sub-categories
// ---------------------------------------------------------------------------
function CategoryRow({ cat, currentCategory, updateFilter, expanded, onSetExpanded }: {
  cat: NavCategory
  currentCategory: string
  updateFilter: (u: Record<string, string>) => void
  expanded: boolean
  onSetExpanded: (open: boolean) => void
}) {
  const hasChildren = (cat.subcategories?.length ?? 0) > 0
  const isParentActive = currentCategory === cat.slug
  const isChildActive = cat.subcategories?.some(s => s.slug === currentCategory) ?? false

  // Auto-expand when this category or a child becomes active; never auto-collapse
  useEffect(() => {
    if ((isParentActive || isChildActive) && !expanded) onSetExpanded(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isParentActive, isChildActive])

  return (
    <div>
      <div className="flex items-center gap-1 py-1.5 group">
        {/* Checkbox — selects parent; shows partial indicator when child is active */}
        <button
          onClick={() => updateFilter({ category: isParentActive ? '' : cat.slug })}
          className={`w-4 h-4 border flex-shrink-0 flex items-center justify-center transition-colors ${
            isParentActive ? 'bg-amber-500 border-amber-500' : 'border-amber-700/40 group-hover:border-amber-500/60'
          }`}
        >
          {isParentActive && (
            <svg className="w-2.5 h-2.5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
          {!isParentActive && isChildActive && (
            <span className="w-2 h-2 bg-amber-500/60 block" />
          )}
        </button>

        {/* Label */}
        <button
          onClick={() => updateFilter({ category: isParentActive ? '' : cat.slug })}
          className={`flex-1 text-left text-sm tracking-wide transition-colors ${
            isParentActive || isChildActive ? 'text-amber-200' : 'text-amber-100/75 group-hover:text-amber-50'
          }`}
        >
          {cat.name}
        </button>

        {/* Expand arrow — only way to collapse */}
        {hasChildren && (
          <button
            onClick={() => onSetExpanded(!expanded)}
            className="p-0.5 text-amber-500/40 hover:text-amber-400 transition-colors"
          >
            <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* Sub-categories — all checked when parent is active */}
      {hasChildren && expanded && (
        <div className="pl-6 border-l border-amber-900/20 ml-2 mt-0.5">
          {cat.subcategories!.map(sub => (
            <CheckRow
              key={sub.id}
              label={sub.name}
              // Checked if parent active (all included) OR this specific sub is selected
              checked={isParentActive || currentCategory === sub.slug}
              onChange={() => {
                if (isParentActive) {
                  // Parent is active — clicking a sub switches to that sub only
                  updateFilter({ category: sub.slug })
                } else {
                  updateFilter({ category: currentCategory === sub.slug ? '' : sub.slug })
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sidebar — defined at module level so React never unmounts it on re-render
// ---------------------------------------------------------------------------
interface SidebarProps {
  searchInput: string
  onSearchChange: (v: string) => void
  searchInputRef: React.RefObject<HTMLInputElement | null>
  activeFilterCount: number
  onClearAll: () => void
  filterOptions: FilterOptions
  currentGender: string
  currentCategory: string
  currentConcentration: string
  currentBrand: string
  currentPriceMin: string
  currentPriceMax: string
  navCategories: NavCategory[]
  expandedCats: Record<string, boolean>
  onSetExpanded: (slug: string, open: boolean) => void
  updateFilter: (u: Record<string, string>) => void
}

function Sidebar({
  searchInput, onSearchChange, searchInputRef,
  activeFilterCount, onClearAll,
  filterOptions,
  currentGender, currentCategory, currentConcentration,
  currentBrand, currentPriceMin, currentPriceMax,
  navCategories, expandedCats, onSetExpanded,
  updateFilter,
}: SidebarProps) {
  return (
    <aside className="w-72 flex-shrink-0">
      <div className="sticky top-[80px] bg-lux-surface border border-amber-700/30 p-5">
        {/* Search */}
        <div className="relative mb-5">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500/40"
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={searchInputRef}
            type="search"
            placeholder="Search fragrances…"
            value={searchInput}
            onChange={e => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-lux-bg-alt border border-amber-700/35 text-amber-50 text-sm placeholder:text-amber-400/45 focus:outline-none focus:border-amber-500/60 transition-colors"
          />
        </div>

        {/* Filters header */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-amber-100 font-semibold tracking-wide">Filters</span>
          {activeFilterCount > 0 && (
            <button
              onClick={onClearAll}
              className="text-amber-500 text-xs tracking-widest uppercase hover:text-amber-300 transition-colors"
            >
              Clear All · {activeFilterCount}
            </button>
          )}
        </div>

        {/* For (Gender) */}
        {filterOptions.genders.length > 0 && (
          <FilterSection title="For" activeCount={currentGender ? 1 : 0}>
            {filterOptions.genders.map(g => (
              <CheckRow
                key={g} label={g}
                checked={currentGender === g}
                onChange={() => updateFilter({ gender: currentGender === g ? '' : g })}
              />
            ))}
          </FilterSection>
        )}

        {/* Categories */}
        <FilterSection title="Categories" activeCount={currentCategory ? 1 : 0}>
          <CheckRow
            label="All Products"
            checked={!currentCategory}
            onChange={() => updateFilter({ category: '' })}
          />
          {navCategories.map(cat => (
            <CategoryRow
              key={cat.id}
              cat={cat}
              currentCategory={currentCategory}
              updateFilter={updateFilter}
              expanded={expandedCats[cat.slug] ?? false}
              onSetExpanded={(open) => onSetExpanded(cat.slug, open)}
            />
          ))}
        </FilterSection>

        {/* Concentration */}
        {filterOptions.concentrations.length > 0 && (
          <FilterSection title="Concentration" activeCount={currentConcentration ? 1 : 0}>
            {filterOptions.concentrations.map(c => (
              <CheckRow
                key={c} label={c}
                checked={currentConcentration === c}
                onChange={() => updateFilter({ concentration: currentConcentration === c ? '' : c })}
              />
            ))}
          </FilterSection>
        )}

        {/* Brand */}
        {filterOptions.brands.length > 0 && (
          <FilterSection title="Brand" activeCount={currentBrand ? 1 : 0}>
            <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1 custom-scroll">
              {filterOptions.brands.map(b => (
                <CheckRow
                  key={b} label={b}
                  checked={currentBrand.toLowerCase() === b.toLowerCase()}
                  onChange={() => updateFilter({ brand: currentBrand.toLowerCase() === b.toLowerCase() ? '' : b })}
                />
              ))}
            </div>
          </FilterSection>
        )}

        {/* Price Range */}
        <FilterSection title="Price Range" activeCount={(currentPriceMin || currentPriceMax) ? 1 : 0}>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="number"
              placeholder={`₹${filterOptions.price_min}`}
              value={currentPriceMin}
              onChange={e => updateFilter({ price_min: e.target.value })}
              className="w-full bg-lux-bg-alt border border-amber-700/35 text-amber-50 text-xs px-2 py-2 placeholder:text-amber-400/45 focus:outline-none focus:border-amber-500/60"
            />
            <span className="text-amber-500/40 text-xs flex-shrink-0">to</span>
            <input
              type="number"
              placeholder={`₹${filterOptions.price_max}`}
              value={currentPriceMax}
              onChange={e => updateFilter({ price_max: e.target.value })}
              className="w-full bg-lux-bg-alt border border-amber-700/35 text-amber-50 text-xs px-2 py-2 placeholder:text-amber-400/45 focus:outline-none focus:border-amber-500/60"
            />
          </div>
        </FilterSection>
      </div>
    </aside>
  )
}

// ---------------------------------------------------------------------------
// Main ShopPage
// ---------------------------------------------------------------------------
export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // URL-driven filter state (?category= preferred; ?sub= supported for older links)
  const qParam             = searchParams.get('q') || ''
  const currentCategory    = searchParams.get('category') || searchParams.get('sub') || searchParams.get('occasion') || searchParams.get('scent') || ''
  const currentSort        = searchParams.get('sort') || 'name'
  const currentPage        = Number(searchParams.get('page') || 1)
  const currentConcentration = searchParams.get('concentration') || ''
  const currentGender      = searchParams.get('gender') || ''
  const currentBrand       = searchParams.get('brand') || ''
  const currentPriceMin    = searchParams.get('price_min') || ''
  const currentPriceMax    = searchParams.get('price_max') || ''

  // Data
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    concentrations: [], genders: [], brands: [], price_min: 0, price_max: 100000,
  })
  const resolvedBrand = useMemo(() => {
    if (!currentBrand) return ''
    const match = filterOptions.brands.find(b =>
      b.toLowerCase() === currentBrand.toLowerCase()
      || b.toLowerCase().replace(/[^a-z0-9]+/g, '-') === currentBrand.toLowerCase(),
    )
    return match || currentBrand
  }, [currentBrand, filterOptions.brands])
  const [navCategories, setNavCategories] = useState<NavCategory[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [productsLoading, setProductsLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Track which collapsible category rows are expanded — persists across filter changes
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({})

  // Local search input value (debounced before hitting URL)
  const [searchInput, setSearchInput] = useState(qParam)

  // Load filter options + nav categories once
  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/products/filters`)
      .then(r => r.json()).then(setFilterOptions).catch(() => {})

    // Fetch top-level nav categories with their children
    fetch(`${APP_CONFIG.backendUrl}/api/nav`)
      .then(r => r.json())
      .then(data => {
        // Flatten nav sections into a flat category tree for the sidebar
        const cats: NavCategory[] = []
        for (const section of (data.sections || [])) {
          if (section.nav_type === 'brands') continue // skip brands mega-menu
          cats.push({ id: section.id, name: section.name, slug: section.slug, subcategories: section.children })
        }
        setNavCategories(cats)
      })
      .catch(() => {})
  }, [])

  // Fetch products whenever any filter changes
  useEffect(() => {
    setProductsLoading(true)
    const url = new URL(`${APP_CONFIG.backendUrl}/api/products`)
    url.searchParams.set('page', String(currentPage))
    url.searchParams.set('per_page', '12')
    url.searchParams.set('sort', currentSort)
    if (qParam)                url.searchParams.set('q', qParam)
    if (currentCategory)       url.searchParams.set('category', currentCategory)
    if (currentConcentration)  url.searchParams.set('concentration', currentConcentration)
    if (currentGender)         url.searchParams.set('gender', currentGender)
    if (resolvedBrand)         url.searchParams.set('brand', resolvedBrand)
    if (currentPriceMin)       url.searchParams.set('price_min', currentPriceMin)
    if (currentPriceMax)       url.searchParams.set('price_max', currentPriceMax)

    fetch(url.toString())
      .then(r => r.json())
      .then(({ products: prods, pagination: pag }) => {
        setProducts(prods)
        setPagination(pag)
      })
      .catch(() => {})
      .finally(() => setProductsLoading(false))
  }, [qParam, currentCategory, currentSort, currentPage, currentConcentration, currentGender, resolvedBrand, currentPriceMin, currentPriceMax])

  // Keep local search input in sync with URL on external navigation
  useEffect(() => { setSearchInput(qParam) }, [qParam])

  const updateFilter = useCallback((updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([k, v]) => v ? next.set(k, v) : next.delete(k))
    // Normalize legacy ?sub= to ?category=
    if ('category' in updates) {
      next.delete('sub')
      next.delete('occasion')
      next.delete('scent')
    }
    next.delete('page')
    setSearchParams(next)
  }, [searchParams, setSearchParams])

  const handleSearchChange = (val: string) => {
    setSearchInput(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => updateFilter({ q: val }), 400)
  }

  const clearAll = () => {
    setSearchInput('')
    setSearchParams({})
  }

  const activeFilterCount = [
    qParam, currentCategory, currentConcentration,
    currentGender, currentBrand, currentPriceMin, currentPriceMax,
  ].filter(Boolean).length

  const categoryLabel = useMemo(() => {
    if (!currentCategory) return ''
    for (const cat of navCategories) {
      if (cat.slug === currentCategory) return cat.name
      const sub = cat.subcategories?.find(s => s.slug === currentCategory)
      if (sub) return sub.name
    }
    return currentCategory.replace(/-/g, ' ')
  }, [currentCategory, navCategories])

  const sidebarProps: SidebarProps = {
    searchInput,
    onSearchChange: handleSearchChange,
    searchInputRef,
    activeFilterCount,
    onClearAll: clearAll,
    filterOptions,
    currentGender,
    currentCategory,
    currentConcentration,
    currentBrand: resolvedBrand,
    currentPriceMin,
    currentPriceMax,
    navCategories,
    expandedCats,
    onSetExpanded: (slug, open) => setExpandedCats(prev => ({ ...prev, [slug]: open })),
    updateFilter,
  }

  return (
    <div className="min-h-screen bg-lux-bg pt-[72px]">
      {/* Page header */}
      <div className="border-b border-amber-700/25 px-6 py-10 text-center relative lux-section">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-900/15 to-transparent pointer-events-none" />
        <p className="text-amber-400/90 text-xs tracking-[0.4em] uppercase mb-2">{APP_CONFIG.name}</p>
        <h1 className="font-serif text-4xl md:text-5xl text-amber-50 tracking-widest">
          {categoryLabel || 'Shop All'}
        </h1>
        <p className="text-amber-200/80 tracking-widest text-sm mt-2">
          {categoryLabel ? `Curated ${categoryLabel.toLowerCase()} for you.` : 'Every fragrance. One destination.'}
        </p>
      </div>

      <div className="max-w-screen-2xl mx-auto px-4 md:px-6 py-8 flex gap-8">
        {/* Desktop sidebar */}
        <div className="hidden lg:block">
          <Sidebar {...sidebarProps} />
        </div>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-50 w-80 overflow-y-auto lg:hidden">
              <Sidebar {...sidebarProps} />
            </div>
          </>
        )}

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Top toolbar */}
          <div className="flex items-center justify-between mb-6 gap-4">
            <div className="flex items-center gap-3">
              {/* Mobile filter toggle */}
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden flex items-center gap-2 border border-amber-900/30 px-3 py-2 text-amber-300/70 text-sm hover:border-amber-500/40 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                </svg>
                Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
              </button>

              {!productsLoading && pagination && (
                <p className="text-stone-500 text-sm tracking-wide">
                  {pagination.total} {pagination.total === 1 ? 'result' : 'results'}
                </p>
              )}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-amber-200/65 text-xs tracking-widest uppercase hidden sm:block">Sort by</span>
              <select
                value={currentSort}
                onChange={e => updateFilter({ sort: e.target.value })}
                className="bg-lux-surface border border-amber-700/35 text-amber-100 text-xs tracking-wide px-3 py-2 focus:outline-none focus:border-amber-500/60 transition-colors"
              >
                {SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap gap-2 mb-5">
              {qParam && (
                <Chip label={`"${qParam}"`} onRemove={() => { setSearchInput(''); updateFilter({ q: '' }) }} />
              )}
              {currentCategory && <Chip label={categoryLabel} onRemove={() => updateFilter({ category: '' })} />}
              {currentConcentration && <Chip label={currentConcentration} onRemove={() => updateFilter({ concentration: '' })} />}
              {currentGender && <Chip label={`For ${currentGender}`} onRemove={() => updateFilter({ gender: '' })} />}
              {resolvedBrand && <Chip label={resolvedBrand} onRemove={() => updateFilter({ brand: '' })} />}
              {(currentPriceMin || currentPriceMax) && (
                <Chip
                  label={`₹${currentPriceMin || '0'} – ₹${currentPriceMax || '∞'}`}
                  onRemove={() => updateFilter({ price_min: '', price_max: '' })}
                />
              )}
            </div>
          )}

          {/* Products grid */}
          {productsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-amber-950/20 animate-pulse border border-amber-900/10" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-amber-200/40 tracking-widest mb-6 text-lg">No fragrances found.</p>
              <button
                onClick={clearAll}
                className="text-amber-500 text-sm tracking-widest uppercase hover:text-amber-300 transition-colors border border-amber-900/30 px-6 py-3"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
                {products.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
              {pagination && pagination.pages > 1 && (
                <Pager
                  pagination={pagination}
                  onPageChange={p => {
                    const next = new URLSearchParams(searchParams)
                    next.set('page', String(p))
                    setSearchParams(next)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------
function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs tracking-wide">
      {label}
      <button onClick={onRemove} className="text-amber-400 hover:text-amber-200 transition-colors ml-0.5">×</button>
    </span>
  )
}

function Pager({ pagination, onPageChange }: { pagination: Pagination; onPageChange: (p: number) => void }) {
  const maxPages = Math.min(pagination.pages, 9)
  return (
    <div className="flex items-center justify-center gap-1.5 mt-14">
      <button
        onClick={() => onPageChange(pagination.page - 1)}
        disabled={pagination.page === 1}
        className="px-4 py-2 text-xs tracking-widest uppercase border border-amber-900/30 text-amber-300/50 hover:border-amber-600/40 hover:text-amber-200 transition-all disabled:opacity-30"
      >← Prev</button>
      {Array.from({ length: maxPages }, (_, i) => i + 1).map(p => (
        <button
          key={p} onClick={() => onPageChange(p)}
          className={`w-10 h-10 text-sm transition-all ${
            p === pagination.page
              ? 'bg-amber-500/20 border border-amber-400/60 text-amber-100'
              : 'border border-amber-900/30 text-amber-300/50 hover:border-amber-600/40 hover:text-amber-200'
          }`}
        >{p}</button>
      ))}
      <button
        onClick={() => onPageChange(pagination.page + 1)}
        disabled={pagination.page === pagination.pages}
        className="px-4 py-2 text-xs tracking-widest uppercase border border-amber-900/30 text-amber-300/50 hover:border-amber-600/40 hover:text-amber-200 transition-all disabled:opacity-30"
      >Next →</button>
    </div>
  )
}
