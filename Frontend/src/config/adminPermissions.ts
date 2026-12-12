export const ADMIN_PERMISSIONS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'products', label: 'Products' },
  { id: 'categories', label: 'Categories' },
  { id: 'users', label: 'Users' },
  { id: 'orders', label: 'Orders' },
] as const

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]['id']

export interface AdminCapableUser {
  is_admin: boolean
  admin_permissions?: string[] | null
  has_admin_access?: boolean
}

export function hasAdminAccess(user: AdminCapableUser | null | undefined): boolean {
  if (!user) return false
  if (user.has_admin_access != null) return user.has_admin_access
  return user.is_admin || (user.admin_permissions?.length ?? 0) > 0
}

export function hasPermission(user: AdminCapableUser | null | undefined, perm: AdminPermission): boolean {
  if (!user) return false
  if (user.is_admin) return true
  return user.admin_permissions?.includes(perm) ?? false
}

export const ROUTE_PERMISSION: Record<string, AdminPermission> = {
  '/admin': 'dashboard',
  '/admin/products': 'products',
  '/admin/categories': 'categories',
  '/admin/users': 'users',
  '/admin/orders': 'orders',
  '/admin/website': 'dashboard',
}

export function firstAllowedAdminRoute(user: AdminCapableUser): string {
  if (hasPermission(user, 'dashboard')) return '/admin'
  for (const { id } of ADMIN_PERMISSIONS) {
    if (hasPermission(user, id)) return `/admin${id === 'dashboard' ? '' : `/${id}`}`
  }
  return '/'
}

export function formatAccessLabel(user: { is_admin: boolean; admin_permissions?: string[] | null }): string {
  if (user.is_admin) return 'Full admin'
  const perms = user.admin_permissions ?? []
  if (!perms.length) return 'Customer'
  const labels = ADMIN_PERMISSIONS.filter(p => perms.includes(p.id)).map(p => p.label)
  return labels.join(', ')
}
