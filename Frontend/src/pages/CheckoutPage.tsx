import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useAuth, type AuthUser } from '../contexts/AuthContext'
import { APP_CONFIG, ROUTES } from '../config/constants'
import { CheckoutOtpModal } from '../components/checkout/CheckoutOtpModal'
import { useSite } from '../contexts/SiteContext'

type CheckoutStep = 'login' | 'address' | 'payment'

const DRAFT_KEY = 'balvarri_checkout_draft'
const FALLBACK_COUPON = 'BALVARRI10'
const RESEND_SECONDS = 30

async function parseApiResponse(res: Response) {
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return res.json()
  }
  const text = await res.text()
  throw new Error(text || `Server error (${res.status})`)
}

interface AddressDraft {
  email: string
  name: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
  notes: string
  addressLabel: 'home' | 'work'
}

const emptyDraft = (email = ''): AddressDraft => ({
  email,
  name: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  notes: '',
  addressLabel: 'home',
})

function mergeDraft(prev: AddressDraft, saved: Partial<AddressDraft>): AddressDraft {
  const next = { ...prev }
  ;(Object.keys(saved) as (keyof AddressDraft)[]).forEach(key => {
    const value = saved[key]
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      next[key] = value as never
    }
  })
  return next
}

function applySavedAddress(
  prev: AddressDraft,
  authUser: AuthUser | null,
  addr?: Partial<AddressDraft> | null,
): AddressDraft {
  const nameFromUser = authUser
    ? `${authUser.first_name || ''} ${authUser.last_name || ''}`.trim()
    : ''
  return {
    ...prev,
    email: authUser?.email || prev.email,
    phone: authUser?.phone || addr?.phone || prev.phone,
    name: nameFromUser || addr?.name || prev.name,
    address: addr?.address || prev.address,
    city: addr?.city || prev.city,
    state: addr?.state || prev.state,
    pincode: addr?.pincode || prev.pincode,
  }
}

async function lookupPincode(pincode: string): Promise<{ city: string; state: string } | null> {
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`)
    const data = await res.json()
    if (data.Status !== 'Success' || !data.PostOffice?.length) return null
    const office = data.PostOffice[0]
    return {
      city: office.District || office.Name || '',
      state: office.State || '',
    }
  } catch {
    return null
  }
}

const fieldClass =
  'w-full bg-white border border-stone-200 text-stone-900 px-4 py-3.5 text-sm rounded-lg placeholder:text-stone-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 transition-colors'
const floatingWrap = 'relative'
const floatingLabel =
  'absolute -top-2.5 left-3 px-1 bg-white text-[11px] text-stone-500 tracking-wide'

export default function CheckoutPage() {
  const { items, total, clearCart } = useCart()
  const { block } = useSite()
  const promo = block('promo')
  const memberCoupon = String(promo?.extra?.code || FALLBACK_COUPON).toUpperCase()
  const memberPercent = Number(promo?.extra?.percent || 10)
  const { user, token, setSession } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<CheckoutStep>(user ? 'address' : 'login')
  const [form, setForm] = useState<AddressDraft>(() =>
    emptyDraft(user?.email || ''),
  )
  const [emailInput, setEmailInput] = useState(user?.email || '')
  const [pendingEmail, setPendingEmail] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [couponError, setCouponError] = useState('')

  const [otpOpen, setOtpOpen] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [maskedEmail, setMaskedEmail] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [addressSaved, setAddressSaved] = useState(false)
  const [pincodeLookup, setPincodeLookup] = useState(false)
  const addressHydratedRef = useRef(false)

  const itemCount = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items])
  const discount = appliedCoupon ? Math.round(total * (memberPercent / 100)) : 0
  const payable = total - discount

  const hydrateSavedAddress = useCallback(async (authToken: string, authUser?: AuthUser | null) => {
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
      if (!res.ok) return
      const data = await res.json()
      const addr = data.last_address as Partial<AddressDraft> | null
      let next = applySavedAddress(emptyDraft(authUser?.email || data.email || ''), authUser || data, addr)
      if (next.pincode.length === 6 && (!next.city || !next.state)) {
        const lookup = await lookupPincode(next.pincode)
        if (lookup) {
          next = { ...next, city: lookup.city || next.city, state: lookup.state || next.state }
        }
      }
      setForm(prev => mergeDraft(prev, next))
      addressHydratedRef.current = true
    } catch {
      /* ignore */
    }
  }, [])

  const handlePincodeChange = async (raw: string) => {
    const pincode = raw.replace(/\D/g, '').slice(0, 6)
    setForm(prev => ({ ...prev, pincode }))
    if (pincode.length !== 6) return

    setPincodeLookup(true)
    const result = await lookupPincode(pincode)
    setPincodeLookup(false)
    if (!result) return

    setForm(prev => ({
      ...prev,
      pincode,
      city: result.city || prev.city,
      state: result.state || prev.state,
    }))
  }

  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as Partial<AddressDraft>
      setForm(prev => mergeDraft(prev, saved))
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    if (!token || addressHydratedRef.current) return
    void hydrateSavedAddress(token, user)
  }, [token, user, hydrateSavedAddress])

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form))
  }, [form])

  useEffect(() => {
    if (user && step === 'login') setStep('address')
  }, [user, step])

  const sendOtp = async (email: string) => {
    setOtpError('')
    setSendingOtp(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/checkout/send-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      const data = await parseApiResponse(res)
      if (!res.ok) throw new Error(data.error || 'Could not send verification code')
      setMaskedEmail(data.masked_email || email)
      setResendCooldown(RESEND_SECONDS)
      setOtpOpen(true)
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Cannot reach server. Make sure the backend is running on port 5001.'
        : err instanceof Error ? err.message : 'Could not send code'
      setOtpError(message)
      throw err
    } finally {
      setSendingOtp(false)
    }
  }

  const handleContinueFromLogin = async () => {
    setError('')
    setOtpError('')
    const email = emailInput.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address to continue.')
      return
    }
    if (user?.email === email) {
      setForm(prev => ({ ...prev, email }))
      if (token) await hydrateSavedAddress(token, user)
      setStep('address')
      return
    }
    try {
      setPendingEmail(email)
      setForm(prev => ({ ...prev, email }))
      await sendOtp(email)
    } catch {
      setError('Could not send verification code. Try again.')
    }
  }

  const verifyOtp = async (otp: string) => {
    if (verifyingOtp) return
    const email = (pendingEmail || form.email || emailInput).trim().toLowerCase()
    if (!email) {
      setOtpError('Email missing. Go back and enter your email again.')
      return
    }
    setOtpError('')
    setVerifyingOtp(true)
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/auth/checkout/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      })
      const data = await parseApiResponse(res)
      if (!res.ok) throw new Error(data.error || 'Invalid verification code')

      setSession(data.token, data.user)
      setOtpOpen(false)

      const addr = data.last_address as Partial<AddressDraft> | null
      setForm(prev => {
        let next = applySavedAddress(prev, data.user as AuthUser, addr)
        return next
      })
      addressHydratedRef.current = true
      setStep('address')

      const pincode = addr?.pincode || form.pincode
      if (pincode?.length === 6) {
        const lookup = await lookupPincode(pincode)
        if (lookup) {
          setForm(prev => ({
            ...prev,
            pincode,
            city: prev.city || lookup.city,
            state: prev.state || lookup.state,
          }))
        }
      }
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Cannot reach server. Make sure the backend is running on port 5001.'
        : err instanceof Error ? err.message : 'Verification failed'
      setOtpError(message)
    } finally {
      setVerifyingOtp(false)
    }
  }

  const applyCoupon = () => {
    setCouponError('')
    const code = couponCode.trim().toUpperCase()
    if (!code) {
      setCouponError('Enter a coupon code.')
      return
    }
    if (!user) {
      setCouponError('Verify your email first to apply member offers.')
      return
    }
    if (code === memberCoupon) {
      setAppliedCoupon(code)
      setCouponError('')
      return
    }
    setCouponError('Invalid coupon code.')
  }

  const removeCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
  }

  const saveAddressAndContinue = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.pincode || form.pincode.length !== 6) {
      setError('Enter a valid 6-digit pincode.')
      return
    }
    if (!form.name.trim()) {
      setError('Enter your full name.')
      return
    }
    if (!form.phone || form.phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }
    if (!form.address.trim() || !form.city.trim() || !form.state.trim()) {
      setError('Complete your delivery address.')
      return
    }

    if (user && token) {
      const parts = form.name.trim().split(/\s+/)
      const firstName = parts[0] || ''
      const lastName = parts.slice(1).join(' ') || ''
      try {
        await fetch(`${APP_CONFIG.backendUrl}/api/auth/me`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            phone: form.phone,
          }),
        })
      } catch {
        /* non-blocking */
      }
    }

    setAddressSaved(true)
    setStep('payment')
    window.scrollTo(0, 0)
  }

  const placeOrder = async () => {
    setError('')
    setLoading(true)
    try {
      const orderItems = items.map(i => ({
        product_id: i.id,
        product_name: i.sizeMl != null ? `${i.name} (${i.sizeMl} ml)` : i.name,
        product_price: i.price,
        quantity: i.quantity,
      }))
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers.Authorization = `Bearer ${token}`

      const res = await fetch(`${APP_CONFIG.backendUrl}/api/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: orderItems,
          total_amount: payable,
          customer_email: form.email.trim(),
          shipping_name: form.name,
          shipping_phone: form.phone,
          shipping_address: form.address,
          shipping_city: form.city,
          shipping_state: form.state,
          shipping_pincode: form.pincode,
          notes: form.notes,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not place order')
      localStorage.removeItem(DRAFT_KEY)
      clearCart()
      navigate(`/order-confirmation/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed')
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center text-center px-4">
        <div>
          <p className="text-stone-500 tracking-widest text-sm uppercase mb-6">Your cart is empty</p>
          <Link
            to={ROUTES.shop}
            className="px-8 py-3 border border-stone-300 text-stone-700 text-xs tracking-[0.2em] uppercase hover:bg-white transition-colors rounded-lg"
          >
            Shop Now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      {/* Sticky header — GoKwik style */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link to={ROUTES.shop} className="p-2 -ml-2 text-stone-600 hover:text-stone-900" aria-label="Back">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="text-center">
            <p className="font-serif text-lg tracking-widest text-stone-900 uppercase">{APP_CONFIG.name}</p>
            {discount > 0 && (
              <p className="text-emerald-600 text-xs font-medium">₹{discount.toLocaleString('en-IN')} saved so far</p>
            )}
          </div>
          <div className="text-right text-sm">
            <p className="text-stone-500 text-xs">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
            <p className="font-semibold text-stone-900">₹{payable.toLocaleString('en-IN')}</p>
          </div>
        </div>
        <p className="text-center text-xs text-amber-800 bg-amber-50 py-1.5 border-t border-amber-100">
          {String(promo?.extra?.checkout_note || 'Members unlock 10% off sitewide after email verification')}
        </p>
        <div className="flex items-center justify-center gap-2 py-2 bg-white border-t border-stone-100 text-[10px] uppercase tracking-widest">
          {(['Email', 'Address', 'Payment'] as const).map((label, i) => {
            const stepIndex = step === 'login' ? 0 : step === 'address' ? 1 : 2
            const active = i === stepIndex
            const done = i < stepIndex
            return (
              <span key={label} className="flex items-center gap-2">
                {i > 0 && <span className="text-stone-300">›</span>}
                <span className={active ? 'text-stone-900 font-semibold' : done ? 'text-stone-600' : 'text-stone-400'}>
                  {label}
                </span>
              </span>
            )
          })}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 pb-32 space-y-4">
        {/* Coupon / savings */}
        <section className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          {appliedCoupon ? (
            <div className="p-4 bg-emerald-50 border-b border-emerald-100">
              <p className="text-emerald-700 text-sm font-medium">You saved ₹{discount.toLocaleString('en-IN')}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-emerald-800 text-sm flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs">✓</span>
                  &quot;{appliedCoupon}&quot; applied
                </span>
                <button type="button" onClick={removeCoupon} className="text-stone-600 text-sm font-medium hover:underline">
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4">
              <p className="text-stone-500 text-xs uppercase tracking-wider mb-2">Offers & Rewards</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError('') }}
                  placeholder="Coupon code"
                  className="flex-1 border border-stone-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="px-4 py-2.5 bg-stone-900 text-white text-xs uppercase tracking-wider rounded-lg hover:bg-stone-800"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-red-600 text-xs mt-2">{couponError}</p>}
            </div>
          )}
        </section>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</div>
        )}

        {/* Step 1: Login */}
        {step === 'login' && (
          <section className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
            <div className="bg-amber-50 border-b border-amber-100 px-4 py-2.5">
              <p className="text-amber-900 text-sm font-medium text-center">Login to Redeem Cashback</p>
            </div>
            <div className="p-5">
              <p className="text-stone-600 text-sm flex items-center gap-2 mb-4">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Login to continue
              </p>
              <div className={floatingWrap}>
                <label className={floatingLabel}>Enter Email Address</label>
                <input
                  type="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  placeholder="you@email.com"
                  className={`${fieldClass} text-base`}
                />
              </div>
              <button
                type="button"
                onClick={handleContinueFromLogin}
                disabled={sendingOtp}
                className="w-full mt-5 py-4 bg-stone-900 text-white text-sm tracking-[0.15em] uppercase font-medium rounded-xl hover:bg-stone-800 transition-colors disabled:opacity-50"
              >
                {sendingOtp ? 'Sending OTP…' : 'Continue'}
              </button>
            </div>
          </section>
        )}

        {/* Step 2: Address */}
        {(step === 'address' || step === 'payment') && (
          <section className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <p className="text-stone-500 text-xs uppercase tracking-wider">Delivery Details</p>
              {step === 'payment' && addressSaved && (
                <button type="button" onClick={() => setStep('address')} className="text-amber-700 text-xs font-medium">
                  Edit
                </button>
              )}
            </div>

            {step === 'address' ? (
              <form id="checkout-address-form" onSubmit={saveAddressAndContinue} className="p-5 space-y-4 pb-28">
                <h2 className="font-serif text-xl text-stone-900">Add Delivery Address</h2>

                <div className={floatingWrap}>
                  <label className={floatingLabel}>Pincode *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={form.pincode}
                    onChange={e => { void handlePincodeChange(e.target.value) }}
                    required
                    className={fieldClass}
                  />
                  {pincodeLookup && (
                    <p className="text-stone-400 text-xs mt-1">Looking up city and state…</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={floatingWrap}>
                    <label className={floatingLabel}>City *</label>
                    <input
                      type="text"
                      autoComplete="address-level2"
                      value={form.city}
                      onChange={e => setForm(p => ({ ...p, city: e.target.value }))}
                      required
                      className={fieldClass}
                    />
                  </div>
                  <div className={floatingWrap}>
                    <label className={floatingLabel}>State *</label>
                    <input
                      type="text"
                      autoComplete="address-level1"
                      value={form.state}
                      onChange={e => setForm(p => ({ ...p, state: e.target.value }))}
                      required
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div className={floatingWrap}>
                  <label className={floatingLabel}>Full Address *</label>
                  <textarea
                    value={form.address}
                    onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                    required
                    rows={3}
                    autoComplete="street-address"
                    placeholder="House no., building, street, area"
                    className={`${fieldClass} resize-none`}
                  />
                </div>

                <p className="text-stone-500 text-xs uppercase tracking-wider pt-2">Customer Information</p>

                <div className={floatingWrap}>
                  <label className={floatingLabel}>Full Name *</label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    required
                    className={fieldClass}
                  />
                </div>

                <div className={floatingWrap}>
                  <label className={floatingLabel}>Mobile Number *</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 border border-r-0 border-stone-200 rounded-l-lg bg-stone-50 text-stone-600 text-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={10}
                      value={form.phone}
                      onChange={e => setForm(p => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                      required
                      className={`${fieldClass} rounded-l-none`}
                    />
                  </div>
                </div>

                <div className={floatingWrap}>
                  <label className={floatingLabel}>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    readOnly
                    className={`${fieldClass} bg-stone-50 text-stone-600`}
                  />
                </div>

                <div>
                  <p className="text-stone-500 text-xs mb-2">Save Address As</p>
                  <div className="flex gap-3">
                    {(['home', 'work'] as const).map(label => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, addressLabel: label }))}
                        className={`flex-1 py-2.5 rounded-lg border text-sm capitalize transition-colors ${
                          form.addressLabel === label
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 text-stone-600 hover:border-stone-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-stone-900 text-white text-sm tracking-[0.15em] uppercase font-medium rounded-xl hover:bg-stone-800 md:hidden"
                >
                  Continue to Payment
                </button>
              </form>
            ) : (
              <div className="p-5 text-sm text-stone-700 space-y-1">
                <p className="font-medium text-stone-900">{form.name}</p>
                <p>{form.address}</p>
                <p>{form.city}, {form.state} — {form.pincode}</p>
                <p className="text-stone-500">+91 {form.phone} · {form.email}</p>
              </div>
            )}
          </section>
        )}

        {/* Step 3: Payment */}
        {step === 'payment' && (
          <section className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-stone-100">
              <p className="text-stone-500 text-xs uppercase tracking-wider">Payment Options</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="w-full p-4 border-2 border-stone-900 bg-stone-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <p className="font-medium text-stone-900">Cash on Delivery</p>
                    <p className="text-stone-500 text-xs mt-0.5">Pay when your order arrives</p>
                  </div>
                  <span className="w-5 h-5 rounded-full border-[5px] border-stone-900 bg-white flex-shrink-0" />
                </div>
              </div>

              <div className="p-4 bg-stone-50 rounded-lg space-y-2 text-sm">
                {items.map(item => (
                  <div key={`${item.id}:${item.sizeMl ?? 0}`} className="flex justify-between">
                    <span className="text-stone-600 truncate pr-2">
                      {item.name}{item.sizeMl ? ` (${item.sizeMl} ml)` : ''} × {item.quantity}
                    </span>
                    <span className="text-stone-900 whitespace-nowrap">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 border-t border-stone-200 pt-2">
                    <span>Coupon ({appliedCoupon})</span>
                    <span>−₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold border-t border-stone-200 pt-2">
                  <span>Total</span>
                  <span>₹{payable.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={placeOrder}
                disabled={loading}
                className="w-full py-4 bg-stone-900 text-white text-sm tracking-[0.15em] uppercase font-medium rounded-xl hover:bg-stone-800 transition-colors disabled:opacity-50"
              >
                {loading ? 'Placing Order…' : `Place Order — ₹${payable.toLocaleString('en-IN')}`}
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Sticky bottom CTA — always visible on address & payment steps */}
      {step === 'address' && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3">
          <div className="max-w-lg mx-auto">
            <button
              type="submit"
              form="checkout-address-form"
              className="w-full py-4 bg-stone-900 text-white text-sm tracking-[0.15em] uppercase font-medium rounded-xl hover:bg-stone-800"
            >
              Continue to Payment
            </button>
          </div>
        </div>
      )}

      {step === 'payment' && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-stone-500 text-xs">Total payable</p>
              <p className="font-semibold text-stone-900 text-lg">₹{payable.toLocaleString('en-IN')}</p>
            </div>
            <button
              type="button"
              onClick={placeOrder}
              disabled={loading}
              className="flex-shrink-0 px-8 py-4 bg-stone-900 text-white text-sm tracking-[0.12em] uppercase font-medium rounded-xl hover:bg-stone-800 disabled:opacity-50"
            >
              {loading ? 'Placing…' : 'Place Order'}
            </button>
          </div>
        </div>
      )}

      <CheckoutOtpModal
        open={otpOpen}
        email={pendingEmail || form.email || emailInput}
        maskedEmail={maskedEmail}
        loading={sendingOtp}
        verifying={verifyingOtp}
        error={otpError}
        resendCooldown={resendCooldown}
        onClose={() => setOtpOpen(false)}
        onEditEmail={() => {
          setOtpOpen(false)
          setOtpError('')
        }}
        onVerify={verifyOtp}
        onResend={() => sendOtp(pendingEmail || form.email || emailInput).catch(() => {})}
      />
    </div>
  )
}
