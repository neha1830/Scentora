import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'
import { APP_CONFIG, ROUTES } from '../config/constants'

export default function CheckoutPage() {
  const { items, total, clearCart } = useCart()
  const { user, token } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    notes: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-center">
        <div>
          <p className="text-amber-400/50 tracking-widest text-sm uppercase mb-6">Your cart is empty</p>
          <Link to={ROUTES.shop} className="px-8 py-3 border border-amber-400/40 text-amber-400 text-xs tracking-[0.2em] uppercase hover:bg-amber-400/10 transition-colors">
            Shop Now
          </Link>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const orderItems = items.map(i => ({
        product_id: i.id,
        product_name: i.name,
        product_price: i.price,
        quantity: i.quantity,
      }))
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`

      const res = await fetch(`${APP_CONFIG.backendUrl}/api/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: orderItems,
          total_amount: total,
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
      clearCart()
      navigate(`/order-confirmation/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black pt-24 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="font-serif text-3xl text-amber-100 tracking-widest mb-10 text-center">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Shipping form */}
          <div>
            <h2 className="text-amber-400/70 text-xs tracking-[0.2em] uppercase mb-6">Shipping Details</h2>


            {error && (
              <div className="mb-6 p-3 border border-red-500/40 bg-red-500/10 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {[
                { field: 'name' as const, label: 'Full Name', type: 'text', required: true, placeholder: 'Ayesha Khan' },
                { field: 'phone' as const, label: 'Phone Number', type: 'tel', required: true, placeholder: '+91 98765 43210' },
                { field: 'address' as const, label: 'Address', type: 'text', required: true, placeholder: '123 MG Road' },
                { field: 'city' as const, label: 'City', type: 'text', required: true, placeholder: 'Mumbai' },
                { field: 'state' as const, label: 'State', type: 'text', required: true, placeholder: 'Maharashtra' },
                { field: 'pincode' as const, label: 'Pincode', type: 'text', required: true, placeholder: '400001' },
              ].map(({ field, label, type, required, placeholder }) => (
                <div key={field}>
                  <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">{label}</label>
                  <input
                    type={type}
                    value={form[field]}
                    onChange={set(field)}
                    required={required}
                    placeholder={placeholder}
                    className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors"
                  />
                </div>
              ))}

              <div>
                <label className="block text-amber-400/70 text-xs tracking-[0.15em] uppercase mb-2">Order Notes (optional)</label>
                <textarea
                  value={form.notes}
                  onChange={set('notes')}
                  rows={3}
                  placeholder="Any special instructions…"
                  className="w-full bg-transparent border border-amber-400/30 text-amber-100 px-4 py-3 text-sm tracking-wide placeholder:text-amber-400/20 focus:outline-none focus:border-amber-400/70 transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 mt-2 bg-amber-400/15 border border-amber-400/50 text-amber-100 tracking-[0.2em] text-sm uppercase hover:bg-amber-400/25 hover:border-amber-400 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Placing Order…' : 'Place Order'}
              </button>
            </form>
          </div>

          {/* Order summary */}
          <div>
            <h2 className="text-amber-400/70 text-xs tracking-[0.2em] uppercase mb-6">Order Summary</h2>
            <div className="border border-amber-400/20 p-6 space-y-4">
              {items.map(item => (
                <div key={item.id} className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <p className="text-amber-100 text-sm">{item.name}</p>
                    {item.brand && <p className="text-amber-400/50 text-xs mt-0.5">{item.brand}</p>}
                    <p className="text-amber-400/60 text-xs mt-1">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-amber-300 text-sm whitespace-nowrap">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}

              <div className="border-t border-amber-400/20 pt-4 flex justify-between">
                <span className="text-amber-400/60 text-xs tracking-[0.15em] uppercase">Total</span>
                <span className="text-amber-100 text-lg font-medium">₹{total.toLocaleString('en-IN')}</span>
              </div>

              <p className="text-amber-400/30 text-xs text-center tracking-wide">
                Payment collected on delivery (COD)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
