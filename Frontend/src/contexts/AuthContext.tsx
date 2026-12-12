import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import { APP_CONFIG } from '../config/constants'
import { hasAdminAccess, type AdminPermission } from '../config/adminPermissions'

export interface AuthUser {
  id: number
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  is_admin: boolean
  admin_permissions: string[]
  has_admin_access: boolean
  email_verified: boolean
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  isAdmin: boolean
  hasAdminAccess: boolean
  hasPermission: (perm: AdminPermission) => boolean
  login: (email: string, password: string) => Promise<AuthUser>
  setSession: (token: string, user: AuthUser) => void
  register: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    phone: string,
    emailVerificationToken: string,
  ) => Promise<AuthUser>
  logout: () => void
  updateProfile: (data: Partial<AuthUser & { password: string }>) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const TOKEN_KEY = 'balvarri_token'

/** Always returns the latest token — reads localStorage directly to avoid React state lag. */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [isLoading, setIsLoading] = useState(true)

  const authFetch = useCallback(async (path: string, opts: RequestInit = {}) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(opts.headers as Record<string, string> || {}) }
    const t = localStorage.getItem(TOKEN_KEY)
    if (t) headers['Authorization'] = `Bearer ${t}`
    const res = await fetch(`${APP_CONFIG.backendUrl}${path}`, { ...opts, headers })
    return res
  }, [])

  const fetchMe = useCallback(async (t: string) => {
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${t}` },
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data)
      } else {
        localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        setUser(null)
      }
    } catch {
      // network error - keep existing state
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (token) {
      fetchMe(token)
    } else {
      setIsLoading(false)
    }
  }, [token, fetchMe])

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await authFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Login failed')
    localStorage.setItem(TOKEN_KEY, data.token)
    setToken(data.token)
    setUser(data.user)
    return data.user as AuthUser
  }

  const setSession = (nextToken: string, nextUser: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken)
    setToken(nextToken)
    setUser(nextUser)
  }

  const register = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    phone: string,
    emailVerificationToken: string,
  ): Promise<AuthUser> => {
    const res = await authFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        phone,
        email_verification_token: emailVerificationToken,
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Registration failed')
    localStorage.setItem(TOKEN_KEY, data.token)
    setToken(data.token)
    setUser(data.user)
    return data.user as AuthUser
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }

  const updateProfile = async (updates: Partial<AuthUser & { password: string }>) => {
    const res = await authFetch('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
    const contentType = res.headers.get('content-type') || ''
    const data = contentType.includes('application/json')
      ? await res.json()
      : { error: `Server error (${res.status}). Try again.` }
    if (!res.ok) throw new Error(data.error || 'Update failed')
    setUser(data)
  }

  const hasPermission = (perm: AdminPermission) => {
    if (!user) return false
    if (user.is_admin) return true
    return user.admin_permissions?.includes(perm) ?? false
  }

  return (
    <AuthContext.Provider value={{
      user, token, isLoading,
      isAdmin: user?.is_admin ?? false,
      hasAdminAccess: hasAdminAccess(user),
      hasPermission,
      login, setSession, register, logout, updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
