import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { ROUTES } from '../config/constants'

export default function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="min-h-screen bg-lux-bg flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        {/* Checkmark */}
        <div className="w-20 h-20 border-2 border-amber-400/60 rounded-full flex items-center justify-center mx-auto mb-8">
          <svg className="w-10 h-10 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="font-serif text-4xl text-amber-100 tracking-wider mb-3">Order Confirmed</h1>
        <p className="text-amber-400/60 tracking-widest text-sm mb-2">
          Thank you for your purchase
        </p>
        {id && (
          <p className="text-amber-400/40 text-xs tracking-widest mb-10">
            Order #{id}
          </p>
        )}

        <p className="text-amber-100/60 text-sm leading-relaxed mb-10">
          We've received your order and will begin processing it shortly.
          Our team will contact you to confirm delivery details.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to={ROUTES.shop}
            className="px-8 py-3 border border-amber-400/40 text-amber-100 text-sm tracking-[0.2em] uppercase hover:bg-amber-400/10 hover:border-amber-400/70 transition-all duration-300"
          >
            Continue Shopping
          </Link>
          <Link
            to={ROUTES.home}
            className="px-8 py-3 border border-amber-400/20 text-amber-400/60 text-sm tracking-[0.2em] uppercase hover:border-amber-400/40 hover:text-amber-400 transition-all duration-300"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  )
}
