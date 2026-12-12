import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import { APP_CONFIG } from '../config/constants'
import { getToken, useAuth } from './AuthContext'

export interface CartItem {
  id: number
  sizeMl: number | null
  slug: string
  name: string
  brand: string | null
  price: number
  imageUrl: string | null
  quantity: number
}

interface CartContextValue {
  items: CartItem[]
  count: number
  total: number
  isOpen: boolean
  signInOpen: boolean
  openCart: () => void
  closeCart: () => void
  dismissSignIn: () => void
  addItem: (item: Omit<CartItem, 'quantity'>, qty?: number) => void
  removeItem: (id: number, sizeMl?: number | null) => void
  updateQty: (id: number, qty: number, sizeMl?: number | null) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

/** This browser visit only. Closing the browser drops a guest bag. */
const SESSION_KEY = 'balvarri_cart_session'
/** Previous forever-bag. Moved into the session once, then removed. */
const LEGACY_KEY = 'balvarri_cart'

type PersistMode = 'none' | 'session' | 'account'

function sameLine(a: CartItem, id: number, sizeMl?: number | null) {
  return a.id === id && (a.sizeMl ?? null) === (sizeMl ?? null)
}

function parseItems(raw: string): CartItem[] {
  const parsed = JSON.parse(raw) as Array<CartItem & { sizeMl?: number | null }>
  if (!Array.isArray(parsed)) return []
  return parsed
    .filter(item => item && typeof item.id === 'number')
    .map(item => ({ ...item, sizeMl: item.sizeMl ?? null, quantity: item.quantity || 1 }))
}

function readSession(): CartItem[] {
  try {
    const session = sessionStorage.getItem(SESSION_KEY)
    if (session) return parseItems(session)
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (!legacy) return []
    const items = parseItems(legacy)
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(items))
    localStorage.removeItem(LEGACY_KEY)
    return items
  } catch {
    return []
  }
}

function writeSession(items: CartItem[]) {
  try {
    if (items.length === 0) sessionStorage.removeItem(SESSION_KEY)
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify(items))
  } catch {
    /* private mode */
  }
}

function mergeBags(account: CartItem[], session: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>()
  for (const item of account) {
    map.set(`${item.id}:${item.sizeMl ?? ''}`, { ...item })
  }
  for (const item of session) {
    const key = `${item.id}:${item.sizeMl ?? ''}`
    const existing = map.get(key)
    if (existing) existing.quantity += item.quantity
    else map.set(key, { ...item })
  }
  return [...map.values()]
}

async function fetchAccountCart(token: string): Promise<CartItem[]> {
  const res = await fetch(`${APP_CONFIG.backendUrl}/api/cart`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Could not load bag')
  const data = await res.json()
  return Array.isArray(data.items) ? data.items : []
}

/** One in-flight account sync per user, so a remounted page cannot add the same bag twice. */
let activeSync: { userId: number; promise: Promise<{ next: CartItem[]; hadSession: boolean }> } | null = null

function beginAccountSync(userId: number, token: string) {
  if (activeSync?.userId === userId) return activeSync.promise
  const session = readSession()
  const promise: Promise<{ next: CartItem[]; hadSession: boolean }> = (async () => {
    try {
      const account = await fetchAccountCart(token)
      const next = session.length
        ? await saveAccountCart(token, mergeBags(account, session))
        : account
      sessionStorage.removeItem(SESSION_KEY)
      localStorage.removeItem(LEGACY_KEY)
      return { next, hadSession: session.length > 0 }
    } finally {
      if (activeSync?.userId === userId) activeSync = null
    }
  })()
  activeSync = { userId, promise }
  return promise
}

async function saveAccountCart(token: string, items: CartItem[]): Promise<CartItem[]> {
  const res = await fetch(`${APP_CONFIG.backendUrl}/api/cart`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      items: items.map(item => ({
        id: item.id,
        sizeMl: item.sizeMl,
        quantity: item.quantity,
      })),
    }),
  })
  if (!res.ok) throw new Error('Could not save bag')
  const data = await res.json()
  return Array.isArray(data.items) ? data.items : []
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  const [items, setItems] = useState<CartItem[]>(readSession)
  const [isOpen, setIsOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const persist = useRef<PersistMode>('none')
  const syncGen = useRef(0)
  const skipSave = useRef(false)
  const prevUserId = useRef<number | null>(null)

  useEffect(() => {
    if (isLoading) return
    let cancelled = false
    const gen = ++syncGen.current

    if (!user) {
      activeSync = null
      persist.current = 'session'
      if (prevUserId.current) {
        sessionStorage.removeItem(SESSION_KEY)
        setItems([])
      }
      prevUserId.current = null
      return
    }

    const token = getToken()
    if (!token) {
      persist.current = 'session'
      setItems(readSession())
      return
    }

    prevUserId.current = user.id
    persist.current = 'none'
    ;(async () => {
      try {
        const result = await beginAccountSync(user.id, token)
        if (cancelled || syncGen.current !== gen) return
        skipSave.current = true
        setItems(result.next)
        persist.current = 'account'
        if (result.hadSession) setIsOpen(true)
      } catch {
        if (cancelled || syncGen.current !== gen) return
        persist.current = 'account'
      }
    })()

    return () => { cancelled = true }
  }, [user, isLoading])

  useEffect(() => {
    if (persist.current === 'session') {
      writeSession(items)
      return
    }
    if (persist.current !== 'account') return
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    const token = getToken()
    if (!token) return
    const handle = window.setTimeout(() => {
      saveAccountCart(token, items)
        .then(next => {
          skipSave.current = true
          setItems(next)
        })
        .catch(() => { /* keep the bag on screen; the next change retries */ })
    }, 300)
    return () => window.clearTimeout(handle)
  }, [items])

  const requireAccount = useCallback(() => {
    if (user || getToken()) return true
    setIsOpen(false)
    setSignInOpen(true)
    return false
  }, [user])

  const addItem = useCallback((product: Omit<CartItem, 'quantity'>, qty = 1) => {
    setItems(prev => {
      const existing = prev.find(i => sameLine(i, product.id, product.sizeMl))
      if (existing) {
        return prev.map(i =>
          sameLine(i, product.id, product.sizeMl)
            ? { ...i, quantity: i.quantity + qty }
            : i,
        )
      }
      return [...prev, { ...product, sizeMl: product.sizeMl ?? null, quantity: qty }]
    })
    if (requireAccount()) setIsOpen(true)
  }, [requireAccount])

  const removeItem = useCallback((id: number, sizeMl?: number | null) => {
    setItems(prev => prev.filter(i => !sameLine(i, id, sizeMl)))
  }, [])

  const updateQty = useCallback((id: number, qty: number, sizeMl?: number | null) => {
    if (qty < 1) return
    setItems(prev => prev.map(i =>
      sameLine(i, id, sizeMl) ? { ...i, quantity: qty } : i,
    ))
  }, [])

  const clearCart = useCallback(() => {
    syncGen.current += 1
    sessionStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(LEGACY_KEY)
    setItems([])
    const token = getToken()
    if (token) {
      saveAccountCart(token, []).catch(() => { /* order already placed */ })
    }
  }, [])

  const openCart = useCallback(() => {
    if (requireAccount()) setIsOpen(true)
  }, [requireAccount])

  const count = items.reduce((s, i) => s + i.quantity, 0)
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)

  return (
    <CartContext.Provider value={{
      items, count, total, isOpen, signInOpen,
      openCart,
      closeCart: () => setIsOpen(false),
      dismissSignIn: () => setSignInOpen(false),
      addItem, removeItem, updateQty, clearCart,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
