/** Standard fragrance bottle sizes (ml) for product variants. */
export const PRODUCT_SIZES_ML = [15, 30, 50, 75, 100, 200, 500] as const

export type ProductSizeMl = (typeof PRODUCT_SIZES_ML)[number]

export interface ProductVariant {
  id?: number
  size_ml: number
  actual_price: number
  selling_price: number
  discount_percent?: number | null
  has_discount?: boolean
}

export interface AdminProductVariant {
  id?: number
  size_ml: number
  actual_price: number
  selling_price?: number | null
  discount_percent?: number | null
  resolved_selling_price?: number | null
}

export interface VariantFormRow {
  size_ml: number
  enabled: boolean
  actual_price: string
  selling_price: string
  discount_percent: string
}

export function emptyVariantRows(): VariantFormRow[] {
  return PRODUCT_SIZES_ML.map((size_ml) => ({
    size_ml,
    enabled: false,
    actual_price: '',
    selling_price: '',
    discount_percent: '',
  }))
}

export function discountFromPrices(actual: number, selling: number): string {
  if (actual <= 0 || selling >= actual) return ''
  const pct = Math.round((1 - selling / actual) * 100)
  return pct > 0 ? String(pct) : ''
}

export function sellingFromDiscount(actual: number, discount: number): string {
  if (actual <= 0 || discount <= 0) return ''
  return String(Math.round(actual * (1 - discount / 100)))
}

export function displayDiscountPercent(variant: ProductVariant): number | null {
  if (variant.discount_percent != null && variant.discount_percent > 0) {
    return Math.round(variant.discount_percent)
  }
  if (variant.has_discount && variant.actual_price > 0 && variant.selling_price < variant.actual_price) {
    return Math.round((1 - variant.selling_price / variant.actual_price) * 100)
  }
  return null
}

export function variantRowsFromApi(variants: AdminProductVariant[] = []): VariantFormRow[] {
  const rows = emptyVariantRows()
  for (const v of variants) {
    const row = rows.find((r) => r.size_ml === v.size_ml)
    if (!row) continue
    row.enabled = true
    row.actual_price = String(Math.round(v.actual_price))
    row.selling_price = v.selling_price != null ? String(Math.round(v.selling_price)) : ''
    if (v.discount_percent != null && v.discount_percent > 0) {
      row.discount_percent = String(Math.round(v.discount_percent))
    } else if (v.selling_price != null && v.selling_price < v.actual_price) {
      row.discount_percent = discountFromPrices(v.actual_price, v.selling_price)
    } else {
      row.discount_percent = ''
    }
  }
  return rows
}

export function applyVariantPricingUpdate(
  row: VariantFormRow,
  patch: Partial<VariantFormRow>,
  source: 'actual' | 'selling' | 'discount',
): VariantFormRow {
  const next = { ...row, ...patch }

  if (next.actual_price.trim() && Number.isFinite(Number(next.actual_price))) {
    next.actual_price = String(Math.round(Number(next.actual_price)))
  }
  if (next.selling_price.trim() && Number.isFinite(Number(next.selling_price))) {
    next.selling_price = String(Math.round(Number(next.selling_price)))
  }
  if (next.discount_percent.trim() && Number.isFinite(Number(next.discount_percent))) {
    next.discount_percent = String(Math.round(Number(next.discount_percent)))
  }

  const actual = Number(next.actual_price)
  if (!next.actual_price.trim() || !Number.isFinite(actual) || actual <= 0) {
    return next
  }

  if (source === 'selling') {
    const sellingStr = next.selling_price.trim()
    next.discount_percent = sellingStr
      ? discountFromPrices(actual, Number(sellingStr))
      : ''
  } else if (source === 'discount') {
    const discStr = next.discount_percent.trim()
    next.selling_price = discStr && Number(discStr) > 0
      ? sellingFromDiscount(actual, Number(discStr))
      : ''
  } else if (source === 'actual') {
    if (next.selling_price.trim()) {
      next.discount_percent = discountFromPrices(actual, Number(next.selling_price))
    } else if (next.discount_percent.trim() && Number(next.discount_percent) > 0) {
      next.selling_price = sellingFromDiscount(actual, Number(next.discount_percent))
    }
  }

  return next
}

export function resolveSellingPrice(
  actual: number,
  sellingRaw: string,
  discountRaw: string,
): number {
  if (sellingRaw.trim()) return Math.round(Number(sellingRaw))
  if (discountRaw.trim()) {
    const pct = Number(discountRaw)
    if (pct > 0) return Math.round(actual * (1 - pct / 100))
  }
  return Math.round(actual)
}

export function variantRowsToPayload(rows: VariantFormRow[]) {
  return rows
    .filter((r) => r.enabled && r.actual_price.trim())
    .map((r) => ({
      size_ml: r.size_ml,
      actual_price: Math.round(Number(r.actual_price)),
      selling_price: r.selling_price.trim() ? Math.round(Number(r.selling_price)) : null,
      discount_percent: r.discount_percent.trim() ? Math.round(Number(r.discount_percent)) : null,
    }))
}

export function lowestSellingPrice(variants: ProductVariant[]): number | null {
  if (!variants.length) return null
  return Math.min(...variants.map((v) => v.selling_price))
}
