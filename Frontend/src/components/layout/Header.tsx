import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { APP_CONFIG, ROUTES } from '../../config/constants'
import { useSite } from '../../contexts/SiteContext'
import { firstAllowedAdminRoute } from '../../config/adminPermissions'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface NavChild { id: number; name: string; slug: string }
interface NavSection {
  id: number
  name: string
  slug: string
  nav_type: 'dropdown' | 'brands' | 'hidden'
  children: NavChild[]
  brands?: string[]
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function chunkBrands(brands: string[], perCol = 20) {
  const cols: { header: string; items: string[] }[] = []
  for (let i = 0; i < brands.length; i += perCol) {
    const chunk = brands.slice(i, i + perCol)
    const first = chunk[0]?.[0]?.toUpperCase() ?? ''
    const last = chunk[chunk.length - 1]?.[0]?.toUpperCase() ?? ''
    cols.push({ header: first === last ? first : `${first} – ${last}`, items: chunk })
  }
  return cols
}

function sectionHasDropdown(section: NavSection): boolean {
  if (section.nav_type === 'brands') {
    return (section.brands?.length ?? 0) > 0
  }
  return section.children.length > 0
}

const DESKTOP_NAV_LINK =
  'text-xs tracking-[0.18em] uppercase text-stone-700 hover:text-stone-950 transition-colors'

// ---------------------------------------------------------------------------
// Dropdown menu (for Collections / Home Fragrance / etc.)
// ---------------------------------------------------------------------------
function SimpleDropdown({ section, onClose }: { section: NavSection; onClose: () => void }) {
  // Shop filters on /shop; other sections use their collection page with ?sub=
  const shopAllHref = section.slug === 'shop' ? '/shop' : `/${section.slug}`
  const childHref = (child: NavChild) =>
    section.slug === 'shop'
      ? `/shop?category=${child.slug}`
      : `/${section.slug}?sub=${child.slug}`

  return (
    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-64 bg-lux-surface border border-amber-700/35 shadow-2xl rounded-sm">
      {/* Top highlight */}
      <div className="h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

      {/* Shop All */}
      <div className="py-2">
        <Link
          to={shopAllHref}
          onClick={onClose}
          className="block px-5 py-2.5 text-xs tracking-widest uppercase text-stone-900 hover:bg-stone-100 transition-colors font-medium"
        >
          Shop All
        </Link>
      </div>

      {section.children.length > 0 && (
        <>
          <div className="mx-5 h-px bg-amber-900/20" />
          <div className="py-2">
            {section.children.map(child => (
              <Link
                key={child.id}
                to={childHref(child)}
                onClick={onClose}
                className="block px-5 py-2.5 text-sm text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition-colors tracking-wide"
              >
                {child.name}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Brands mega-menu (for Designer Perfumes)
// ---------------------------------------------------------------------------
function BrandsMegaMenu({ section, onClose }: { section: NavSection; onClose: () => void }) {
  const columns = chunkBrands(section.brands ?? [], 10)

  return (
    <div className="fixed top-[72px] left-1/2 -translate-x-1/2 bg-lux-surface border border-amber-700/35 border-t-0 shadow-2xl z-40 w-auto min-w-[520px] max-w-3xl">
      {/* Top highlight */}
      <div className="h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />

      <div className="px-7 py-6">
        {/* Header */}
        <div className="flex items-center gap-2 mb-5 pb-3 border-b border-amber-900/25">
          <span className="font-serif text-base text-amber-200 tracking-wider">{section.name}</span>
          <span className="text-amber-500 text-xs tracking-widest uppercase">— All Houses</span>
        </div>

        {columns.length === 0 ? (
          <p className="text-amber-100/40 text-sm italic">
            No brands yet — add products with brand names in the admin panel.
          </p>
        ) : (
          <div className="flex gap-8">
            {columns.map((col, idx) => (
              <div key={idx} className="min-w-[140px]">
                <p className="text-amber-400 text-[10px] font-semibold tracking-[0.2em] uppercase mb-2.5 pb-1.5 border-b border-amber-800/40">
                  {col.header}
                </p>
                <ul className="space-y-1.5">
                  {col.items.map(brand => (
                    <li key={brand}>
                      <Link
                        to={`/shop?brand=${encodeURIComponent(brand)}`}
                        onClick={onClose}
                        className="text-sm text-stone-800 hover:text-stone-950 transition-colors tracking-wide"
                      >
                        {brand}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Single desktop nav item with hover logic
// ---------------------------------------------------------------------------
function NavItem({ section, onClose }: { section: NavSection; onClose: () => void }) {
  const [open, setOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasDropdown = sectionHasDropdown(section)

  if (!hasDropdown) {
    const href = section.slug === 'shop' ? '/shop' : `/${section.slug}`
    return (
      <Link to={href} className={DESKTOP_NAV_LINK}>
        {section.name}
      </Link>
    )
  }

  const enter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setOpen(true)
  }
  const leave = () => {
    timerRef.current = setTimeout(() => setOpen(false), 120)
  }

  return (
    <div
      className="relative"
      onMouseEnter={enter}
      onMouseLeave={leave}
      onFocus={enter}
      onBlur={leave}
    >
      <button
        className={`flex items-center gap-1 text-xs tracking-widest uppercase transition-colors ${
          open ? 'text-stone-950' : 'text-stone-800 hover:text-stone-950'
        }`}
      >
        {section.name}
        <svg
          className={`w-3 h-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Brands mega-menu: opacity-only transition (no transform — transform breaks fixed positioning) */}
      {section.nav_type === 'brands' ? (
        <div className={`transition-opacity duration-200 ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <BrandsMegaMenu section={section} onClose={() => { setOpen(false); onClose() }} />
        </div>
      ) : (
        <div className={`transition-all duration-200 ${open ? 'opacity-100 pointer-events-auto translate-y-0' : 'opacity-0 pointer-events-none -translate-y-1'}`}>
          <SimpleDropdown section={section} onClose={() => { setOpen(false); onClose() }} />
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mobile accordion item
// ---------------------------------------------------------------------------
function MobileNavItem({ section, onClose }: { section: NavSection; onClose: () => void }) {
  const [open, setOpen] = useState(false)
  const hasDropdown = sectionHasDropdown(section)

  if (!hasDropdown) {
    const href = section.slug === 'shop' ? '/shop' : `/${section.slug}`
    return (
      <li>
        <Link
          to={href}
          onClick={onClose}
          className="font-serif text-xl tracking-widest text-stone-900 hover:text-stone-600 transition-colors py-1 block"
        >
          {section.name}
        </Link>
      </li>
    )
  }

  return (
    <li>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between font-serif text-xl tracking-widest text-stone-900 hover:text-stone-600 transition-colors py-1"
      >
        {section.name}
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <ul className="mt-2 ml-4 space-y-2 border-l border-amber-900/20 pl-4">
          <li>
            <Link
              to={section.slug === 'shop' ? '/shop' : `/${section.slug}`}
              onClick={onClose}
              className="block text-sm text-stone-900 hover:text-stone-600 transition-colors tracking-wide py-1"
            >
              Shop All
            </Link>
          </li>

          {section.nav_type === 'brands' && (section.brands ?? []).slice(0, 10).map(brand => (
            <li key={brand}>
              <Link
                to={`/shop?brand=${encodeURIComponent(brand)}`}
                onClick={onClose}
                className="block text-sm text-stone-700 hover:text-stone-950 transition-colors tracking-wide py-1"
              >
                {brand}
              </Link>
            </li>
          ))}

          {section.nav_type !== 'brands' && section.children.map(child => (
            <li key={child.id}>
              <Link
                to={section.slug === 'shop'
                  ? `/shop?category=${child.slug}`
                  : `/${section.slug}?sub=${child.slug}`}
                onClick={onClose}
                className="block text-sm text-stone-700 hover:text-stone-950 transition-colors tracking-wide py-1"
              >
                {child.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------
// Main Header
// ---------------------------------------------------------------------------
export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [sections, setSections] = useState<NavSection[]>([])
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, hasAdminAccess } = useAuth()
  const { settings } = useSite()
  const { count, openCart } = useCart()

  // Fetch nav sections once
  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/nav`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.sections) setSections(d.sections) })
      .catch(() => {})
  }, [])

  useEffect(() => { setMenuOpen(false); setUserMenuOpen(false) }, [pathname])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  useEffect(() => {
    if (!userMenuOpen) return
    const h = () => setUserMenuOpen(false)
    document.addEventListener('click', h)
    return () => document.removeEventListener('click', h)
  }, [userMenuOpen])

  const handleLogout = useCallback(() => {
    logout()
    navigate(ROUTES.home)
  }, [logout, navigate])

  return (
    <>
      <header
        id="main-header"
        className="fixed top-0 left-0 right-0 z-50 bg-lux-bg/95 backdrop-blur-md border-b border-amber-700/30"
        style={{ '--header-height': '72px' } as React.CSSProperties}
      >
        <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between">
          {/* Logo */}
          <Link
            to={ROUTES.home}
            className="font-serif text-2xl tracking-widest text-stone-950 hover:text-stone-700 transition-colors"
          >
            {settings.site_name || APP_CONFIG.name}
          </Link>

          {/* Desktop nav — dynamic mega-menu items */}
          <nav className="hidden md:flex items-center gap-8">
            <NavLink
              to={ROUTES.home}
              end
              className={({ isActive }) =>
                `text-xs tracking-widest uppercase transition-colors ${
                  isActive ? 'text-stone-950 font-semibold' : 'text-stone-800 hover:text-stone-950'
                }`
              }
            >
              Home
            </NavLink>

            {sections.map(section => (
              <NavItem key={section.id} section={section} onClose={() => {}} />
            ))}
          </nav>

          {/* Right icons */}
          <div className="flex items-center gap-5">
            {/* Cart */}
            <button
              onClick={openCart}
              className="relative text-stone-800 hover:text-stone-950 transition-colors"
              aria-label="Open cart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {count > 9 ? '9+' : count}
                </span>
              )}
            </button>

            {/* User menu (desktop) */}
            <div className="hidden md:block relative" onClick={e => e.stopPropagation()}>
              {user ? (
                <>
                  <button
                    onClick={() => setUserMenuOpen(o => !o)}
                    className="text-stone-800 hover:text-stone-950 transition-colors flex items-center gap-1.5"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-xs tracking-wider">
                      {user.first_name || user.email.split('@')[0]}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-lux-surface border border-amber-400/20 shadow-xl">
                      <Link to={ROUTES.account} className="block px-4 py-3 text-sm text-amber-100/80 hover:text-amber-300 hover:bg-amber-400/5 transition-colors tracking-wide">
                        My Account
                      </Link>
                      {hasAdminAccess && user && (
                        <Link to={firstAllowedAdminRoute(user)} className="block px-4 py-3 text-sm text-amber-400/70 hover:text-amber-300 hover:bg-amber-400/5 transition-colors tracking-wide border-t border-amber-400/10">
                          Admin Panel
                        </Link>
                      )}
                      <button onClick={handleLogout} className="w-full text-left px-4 py-3 text-sm text-red-400/60 hover:text-red-400 hover:bg-red-400/5 transition-colors tracking-wide border-t border-amber-400/10">
                        Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link to={ROUTES.login} className="text-stone-800 hover:text-stone-950 transition-colors text-xs tracking-widest uppercase">
                  Sign In
                </Link>
              )}
            </div>

            {/* Hamburger (mobile) */}
            <button
              onClick={() => setMenuOpen(o => !o)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="md:hidden flex flex-col justify-center items-center w-10 h-10 gap-1.5"
            >
              <span className={`block w-6 h-px bg-stone-900 transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
              <span className={`block w-6 h-px bg-stone-900 transition-all duration-300 ${menuOpen ? 'opacity-0 scale-x-0' : ''}`} />
              <span className={`block w-6 h-px bg-stone-900 transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      {menuOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden />
      )}

      {/* Mobile drawer */}
      <nav
        className={`fixed top-0 right-0 bottom-0 w-80 bg-lux-bg-alt border-l border-amber-900/30 z-50 md:hidden flex flex-col pt-24 pb-12 px-8 transition-transform duration-300 ease-out overflow-y-auto ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Mobile navigation"
      >
        <ul className="flex flex-col gap-6">
          <li>
            <NavLink
              to={ROUTES.home}
              end
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `font-serif text-xl tracking-widest transition-colors ${
                  isActive ? 'text-stone-950' : 'text-stone-900'
                }`
              }
            >
              Home
            </NavLink>
          </li>
          {sections.map(section => (
            <MobileNavItem key={section.id} section={section} onClose={() => setMenuOpen(false)} />
          ))}
        </ul>

        <div className="mt-8 pt-8 border-t border-amber-900/20 space-y-4">
          {user ? (
            <>
              <Link to={ROUTES.account} onClick={() => setMenuOpen(false)} className="block text-amber-100/70 text-sm tracking-widest uppercase hover:text-amber-300 transition-colors">
                My Account
              </Link>
              {hasAdminAccess && user && (
                <Link to={firstAllowedAdminRoute(user)} onClick={() => setMenuOpen(false)} className="block text-amber-400/60 text-sm tracking-widest uppercase hover:text-amber-300 transition-colors">
                  Admin Panel
                </Link>
              )}
              <button onClick={handleLogout} className="block text-red-400/50 text-sm tracking-widest uppercase hover:text-red-400 transition-colors">
                Sign Out
              </button>
            </>
          ) : (
            <Link to={ROUTES.login} onClick={() => setMenuOpen(false)} className="block text-amber-100/70 text-sm tracking-widest uppercase hover:text-amber-300 transition-colors">
              Sign In
            </Link>
          )}
        </div>

        <div className="mt-auto pt-8 border-t border-amber-900/20">
          <p className="text-stone-400 text-xs tracking-[0.3em] uppercase">{settings.tagline || APP_CONFIG.tagline}</p>
        </div>
      </nav>
    </>
  )
}
