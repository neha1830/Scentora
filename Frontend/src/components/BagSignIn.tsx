import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { ROUTES } from '../config/constants'

/** Shown when a guest adds to the bag or opens it. The bag is not kept until they sign in. */
export function BagSignIn() {
  const { count, signInOpen, dismissSignIn } = useCart()
  const location = useLocation()

  if (!signInOpen) return null

  const from = `${location.pathname}${location.search}`

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
      <button
        type="button"
        className="absolute inset-0 bg-stone-950/40"
        aria-label="Close"
        onClick={dismissSignIn}
      />
      <div className="relative w-full max-w-md bg-lux-surface border border-stone-200 shadow-2xl px-8 py-8">
        <h2 className="font-serif text-2xl text-stone-950 tracking-wide text-center">
          Sign in to keep your bag
        </h2>
        <p className="mt-4 text-sm text-stone-600 leading-relaxed text-center">
          {count > 0
            ? `This bag is held in this browser only. Sign in and it is saved to your account, on every device, until you buy or remove it.`
            : 'Your saved bag lives on your account. Sign in to open it.'}
        </p>
        <div className="mt-8 space-y-3">
          <Link
            to={ROUTES.login}
            state={{ from }}
            onClick={dismissSignIn}
            className="block w-full py-3.5 bg-stone-900 text-white text-center text-xs tracking-[0.2em] uppercase hover:bg-stone-800 transition-colors"
          >
            Sign in
          </Link>
          <Link
            to={ROUTES.signup}
            state={{ from }}
            onClick={dismissSignIn}
            className="block w-full py-3.5 border border-stone-300 text-stone-900 text-center text-xs tracking-[0.2em] uppercase hover:border-stone-900 transition-colors"
          >
            Create account
          </Link>
          <button
            type="button"
            onClick={dismissSignIn}
            className="block w-full py-2 text-stone-500 text-xs tracking-widest uppercase hover:text-stone-800 transition-colors"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  )
}
