import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG, ROUTES } from '../../config/constants'

interface Stats {
  products: number
  categories: number
  orders: number
  users: number
  pending_orders: number
}

const STAT_CARDS = (s: Stats) => [
  {
    label: 'Products',
    value: s.products,
    link: ROUTES.adminProducts,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    color: 'amber',
    bg: 'bg-amber-50',
    text: 'text-amber-600',
  },
  {
    label: 'Categories',
    value: s.categories,
    link: ROUTES.adminCategories,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
      </svg>
    ),
    color: 'blue',
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  {
    label: 'Total Orders',
    value: s.orders,
    link: ROUTES.adminOrders,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    color: 'green',
    bg: 'bg-green-50',
    text: 'text-green-600',
  },
  {
    label: 'Pending Orders',
    value: s.pending_orders,
    link: `${ROUTES.adminOrders}?status=pending`,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'orange',
    bg: 'bg-orange-50',
    text: 'text-orange-600',
  },
  {
    label: 'Users',
    value: s.users,
    link: ROUTES.adminUsers,
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    color: 'purple',
    bg: 'bg-purple-50',
    text: 'text-purple-600',
  },
]

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => r.json())
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-6xl">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back — here's your store at a glance.</p>
      </div>

      {/* Stats grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-gray-100 rounded-xl animate-pulse shadow-sm" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {STAT_CARDS(stats).map(card => (
            <Link
              key={card.label}
              to={card.link}
              className="group bg-white border border-gray-100 rounded-xl p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className={`w-10 h-10 ${card.bg} rounded-lg flex items-center justify-center mb-3 ${card.text}`}>
                {card.icon}
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="text-gray-500 text-xs font-medium mt-1">{card.label}</p>
            </Link>
          ))}
        </div>
      ) : null}

      {/* Quick actions */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              label: 'Add New Product',
              desc: 'Create a new fragrance listing',
              to: `${ROUTES.adminProducts}?action=new`,
              icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v16m8-8H4" />
                </svg>
              ),
              color: 'text-amber-600 bg-amber-50',
            },
            {
              label: 'Manage Categories',
              desc: 'Organise your collections',
              to: ROUTES.adminCategories,
              icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
              ),
              color: 'text-blue-600 bg-blue-50',
            },
            {
              label: 'View Orders',
              desc: 'Review and update orders',
              to: ROUTES.adminOrders,
              icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              ),
              color: 'text-green-600 bg-green-50',
            },
          ].map(action => (
            <Link
              key={action.label}
              to={action.to}
              className="bg-white border border-gray-100 rounded-xl p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex items-start gap-4"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${action.color}`}>
                {action.icon}
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">{action.label}</p>
                <p className="text-gray-400 text-xs mt-0.5">{action.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent orders placeholder */}
      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Recent Activity</h2>
          <Link to={ROUTES.adminOrders} className="text-amber-600 text-sm hover:text-amber-700 font-medium">
            View all →
          </Link>
        </div>
        <p className="text-gray-400 text-sm">
          New orders and activity will appear here. Head to the Orders tab to review them.
        </p>
      </div>
    </div>
  )
}
