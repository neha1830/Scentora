/**
 * Admin category wizard — fixed sections, categories, and subcategories.
 * Slugs are wired to the live site; client picks friendly labels from dropdowns.
 */

export type SectionKey = 'header' | 'homepage' | `custom:${number}`

export interface SubcategoryPreset {
  id: string
  label: string
  slug: string
  sort_order: number
}

export interface CategoryTierPreset {
  id: string
  label: string
  slug: string
  defaultName: string
  nav_type: 'dropdown' | 'hidden'
  nav_order?: number
  sort_order: number
  subcategories: SubcategoryPreset[]
}

export interface FixedSection {
  id: 'header' | 'homepage'
  label: string
}

export const FIXED_SECTIONS: FixedSection[] = [
  { id: 'header', label: 'Header' },
  { id: 'homepage', label: 'Home Page' },
]

export const NONE_SUBCATEGORY = 'none'
export const CUSTOM_CATEGORY_ID = 'custom-category'
export const CUSTOM_SUBCATEGORY_ID = 'custom-subcategory'

const sub = (id: string, label: string, slug: string, sort_order: number): SubcategoryPreset =>
  ({ id, label, slug, sort_order })

export const CATEGORIES_BY_SECTION: Record<'header' | 'homepage', CategoryTierPreset[]> = {
  header: [
    {
      id: 'shop',
      label: 'Shop',
      slug: 'shop',
      defaultName: 'Shop',
      nav_type: 'dropdown',
      nav_order: 1,
      sort_order: 1,
      subcategories: [
        sub('shop-mens', "Men's Perfumes", 'mens-perfumes', 1),
        sub('shop-womens', "Women's Perfumes", 'womens-perfumes', 2),
        sub('shop-unisex', 'Unisex Perfumes', 'unisex-perfumes', 3),
        sub('shop-luxury', 'Luxury Collections', 'luxury-collections', 4),
        sub('shop-new', 'New Arrivals', 'new-arrivals', 5),
      ],
    },
    {
      id: 'gift-sets',
      label: 'Gift Sets',
      slug: 'gift-sets',
      defaultName: 'Gift Sets',
      nav_type: 'dropdown',
      nav_order: 2,
      sort_order: 2,
      subcategories: [],
    },
  ],
  homepage: [
    {
      id: 'occasion',
      label: 'Occasion',
      slug: 'shop-by-occasion',
      defaultName: 'Shop by Occasion',
      nav_type: 'hidden',
      sort_order: 10,
      subcategories: [
        sub('occ-office', 'Office', 'office', 1),
        sub('occ-date-night', 'Date Night', 'date-night', 2),
        sub('occ-wedding', 'Wedding', 'wedding', 3),
        sub('occ-party', 'Party', 'party', 4),
        sub('occ-daily', 'Daily Wear', 'daily-wear', 5),
      ],
    },
    {
      id: 'scent-family',
      label: 'Scent Family',
      slug: 'scent-families',
      defaultName: 'Scent Families',
      nav_type: 'hidden',
      sort_order: 11,
      subcategories: [
        sub('scent-floral', 'Floral', 'floral', 1),
        sub('scent-oriental', 'Oriental', 'oriental', 2),
        sub('scent-woody', 'Woody', 'woody', 3),
        sub('scent-fresh', 'Fresh', 'fresh', 4),
        sub('scent-citrus', 'Citrus', 'citrus', 5),
        sub('scent-aquatic', 'Aquatic', 'aquatic', 6),
      ],
    },
  ],
}

export function isFixedSection(key: string): key is 'header' | 'homepage' {
  return key === 'header' || key === 'homepage'
}

export function parseSectionKey(key: string): SectionKey {
  if (isFixedSection(key)) return key
  if (key.startsWith('custom:')) return key as SectionKey
  return 'header'
}

export function getCategoryTier(sectionKey: string, categoryId: string): CategoryTierPreset | undefined {
  if (!isFixedSection(sectionKey)) return undefined
  return CATEGORIES_BY_SECTION[sectionKey].find(c => c.id === categoryId)
}

export function getSubcategoryTier(
  sectionKey: string,
  categoryId: string,
  subId: string,
): SubcategoryPreset | undefined {
  const cat = getCategoryTier(sectionKey, categoryId)
  return cat?.subcategories.find(s => s.id === subId)
}

export function sectionDisplayLabel(
  sectionKey: string,
  customSections: { id: number; name: string }[],
): string {
  if (sectionKey === 'header') return 'Header'
  if (sectionKey === 'homepage') return 'Home Page'
  if (sectionKey.startsWith('custom:')) {
    const id = Number(sectionKey.replace('custom:', ''))
    return customSections.find(s => s.id === id)?.name ?? ''
  }
  return ''
}

export function categoryDisplayLabel(sectionKey: string, categoryId: string): string {
  if (!isFixedSection(sectionKey)) return categoryId
  const tier = getCategoryTier(sectionKey, categoryId)
  return tier?.label ?? categoryId
}

export function subcategoryDisplayLabel(
  sectionKey: string,
  categoryId: string,
  subcategoryId: string,
): string {
  if (subcategoryId === NONE_SUBCATEGORY) return ''
  if (!isFixedSection(sectionKey)) return subcategoryId
  return getSubcategoryTier(sectionKey, categoryId, subcategoryId)?.label ?? subcategoryId
}

export function matchFixedSection(input: string): 'header' | 'homepage' | null {
  const t = input.trim().toLowerCase()
  if (t === 'header') return 'header'
  if (t === 'home page' || t === 'homepage') return 'homepage'
  return null
}

export function matchCategoryTier(sectionKey: 'header' | 'homepage', input: string): CategoryTierPreset | null {
  const t = input.trim().toLowerCase()
  return CATEGORIES_BY_SECTION[sectionKey].find(
    c => c.label.toLowerCase() === t || c.slug.toLowerCase() === t,
  ) ?? null
}

export function matchSubcategoryTier(
  tier: CategoryTierPreset,
  input: string,
): SubcategoryPreset | null {
  const t = input.trim().toLowerCase()
  if (!t) return null
  return tier.subcategories.find(
    s => s.label.toLowerCase() === t || s.slug.toLowerCase() === t,
  ) ?? null
}

/** Map a saved DB row back to wizard fields (best effort). */
export function inferWizardFromCategory(
  cat: { id: number; slug: string; parent_id: number | null; nav_type: string | null },
  all: { id: number; slug: string; parent_id: number | null; nav_type: string | null }[],
): {
  sectionKey: string
  categoryId: string
  subcategoryId: string
} {
  const parent = cat.parent_id ? all.find(c => c.id === cat.parent_id) : null
  const grand = parent?.parent_id ? all.find(c => c.id === parent.parent_id) : null

  // Leaf under fixed header/home middle tier
  if (parent) {
    for (const section of ['header', 'homepage'] as const) {
      for (const tier of CATEGORIES_BY_SECTION[section]) {
        if (parent.slug === tier.slug) {
          const sub = tier.subcategories.find(s => s.slug === cat.slug)
          return {
            sectionKey: section,
            categoryId: tier.id,
            subcategoryId: sub?.id ?? CUSTOM_SUBCATEGORY_ID,
          }
        }
      }
    }
    // Leaf under custom section's category
    if (grand?.nav_type === 'section') {
      return {
        sectionKey: `custom:${grand.id}`,
        categoryId: parent.slug,
        subcategoryId: CUSTOM_SUBCATEGORY_ID,
      }
    }
    if (parent.nav_type === 'section') {
      return {
        sectionKey: `custom:${parent.id}`,
        categoryId: cat.slug,
        subcategoryId: NONE_SUBCATEGORY,
      }
    }
  }

  // Middle tier (top-level shop, gift-sets, scent-families, etc.)
  for (const section of ['header', 'homepage'] as const) {
    const tier = CATEGORIES_BY_SECTION[section].find(t => t.slug === cat.slug)
    if (tier) {
      return { sectionKey: section, categoryId: tier.id, subcategoryId: NONE_SUBCATEGORY }
    }
  }

  if (cat.nav_type === 'section') {
    return { sectionKey: `custom:${cat.id}`, categoryId: CUSTOM_CATEGORY_ID, subcategoryId: NONE_SUBCATEGORY }
  }

  return { sectionKey: 'header', categoryId: CUSTOM_CATEGORY_ID, subcategoryId: NONE_SUBCATEGORY }
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
