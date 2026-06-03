import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../config/constants'

export function CartDrawer() {
  const { items, count, total, isOpen, closeCart, removeItem, updateQty } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleCheckout = () => {
    closeCart()
    if (user) {
      navigate(ROUTES.checkout)
    } else {
      // Save destination so login page can redirect back after sign-in
      navigate(ROUTES.login, { state: { from: ROUTES.checkout } })
    }
  }

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 z-50 backdrop-blur-sm"
        onClick={closeCart}
      />

      {/* Drawer */}
      <aside className="fixed right-0 top-0 h-full w-full max-w-md bg-neutral-950 border-l border-amber-400/20 z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-amber-400/20">
          <div>
            <h2 className="font-serif text-xl text-amber-100 tracking-wider">Your Cart</h2>
            <p className="text-amber-400/50 text-xs tracking-widest mt-0.5">{count} {count === 1 ? 'item' : 'items'}</p>
          </div>
          <button
            onClick={closeCart}
            className="text-amber-400/60 hover:text-amber-400 transition-colors p-1"
            aria-label="Close cart"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <svg className="w-16 h-16 text-amber-400/20 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <p className="text-amber-400/50 tracking-widest text-sm uppercase">Your cart is empty</p>
              <Link
                to={ROUTES.shop}
                onClick={closeCart}
                className="mt-6 px-8 py-3 border border-amber-400/40 text-amber-400 text-xs tracking-[0.2em] uppercase hover:bg-amber-400/10 transition-colors"
              >
                Explore Fragrances
              </Link>
            </div>
          ) : (
            items.map(item => (
              <div key={item.id} className="flex gap-4 border-b border-amber-400/10 pb-4">
                {/* Image */}
                <div className="w-20 h-20 bg-neutral-900 border border-amber-400/10 flex-shrink-0 overflow-hidden">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-amber-400/20 text-xl">◈</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <Link
                    to={ROUTES.product(item.slug)}
                    onClick={closeCart}
                    className="text-amber-100 text-sm font-medium hover:text-amber-300 transition-colors line-clamp-1"
                  >
                    {item.name}
                  </Link>
                  {item.brand && (
                    <p className="text-amber-400/50 text-xs tracking-wider mt-0.5">{item.brand}</p>
                  )}
                  <p className="text-amber-300 text-sm mt-1">₹{item.price.toLocaleString('en-IN')}</p>

                  {/* Quantity */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      className="w-6 h-6 border border-amber-400/30 text-amber-400 text-xs flex items-center justify-center hover:border-amber-400/60 disabled:opacity-30 transition-colors"
                    >
                      −
                    </button>
                    <span className="text-amber-100 text-sm w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      className="w-6 h-6 border border-amber-400/30 text-amber-400 text-xs flex items-center justify-center hover:border-amber-400/60 transition-colors"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="ml-auto text-amber-400/30 hover:text-red-400/70 transition-colors"
                      aria-label="Remove"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-amber-400/20 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-amber-400/60 text-xs tracking-[0.15em] uppercase">Subtotal</span>
              <span className="text-amber-100 font-medium text-lg">₹{total.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-amber-400/40 text-xs text-center tracking-wide">Shipping & taxes calculated at checkout</p>
            <button
              onClick={handleCheckout}
              className="block w-full py-4 bg-amber-400/15 border border-amber-400/50 text-amber-100 text-center tracking-[0.2em] text-sm uppercase hover:bg-amber-400/25 hover:border-amber-400 transition-all duration-300"
            >
              {user ? 'Proceed to Checkout' : 'Login to Checkout'}
            </button>
            <button
              onClick={closeCart}
              className="block w-full text-center text-amber-400/50 text-xs tracking-widest uppercase hover:text-amber-400 transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
