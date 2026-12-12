import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom'
import { ScrollToTop } from '../components/ScrollToTop'
import { MainLayout } from '../components/layout/MainLayout'
import { HomePage } from '../pages/HomePage'
import { CollectionDetailPage } from '../pages/CollectionDetailPage'
import { ShopPage } from '../pages/ShopPage'
import { ProductDetailPage } from '../pages/ProductDetailPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import LoginPage from '../pages/LoginPage'
import SignupPage from '../pages/SignupPage'
import AccountPage from '../pages/AccountPage'
import CheckoutPage from '../pages/CheckoutPage'
import OrderConfirmationPage from '../pages/OrderConfirmationPage'
import AdminLayout from '../pages/admin/AdminLayout'

const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'))
const AdminProductsPage = lazy(() => import('../pages/admin/AdminProductsPage'))
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'))
const AdminOrdersPage = lazy(() => import('../pages/admin/AdminOrdersPage'))
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'))
const AdminWebsitePage = lazy(() => import('../pages/admin/AdminWebsitePage'))

function AdminFallback() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="w-8 h-8 border-2 border-gray-200 border-t-amber-500 rounded-full animate-spin" />
    </div>
  )
}

function RootLayout() {
  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  )
}

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <Suspense fallback={<AdminFallback />}><AdminDashboard /></Suspense> },
      { path: 'products', element: <Suspense fallback={<AdminFallback />}><AdminProductsPage /></Suspense> },
      { path: 'categories', element: <Suspense fallback={<AdminFallback />}><AdminCategoriesPage /></Suspense> },
      { path: 'orders', element: <Suspense fallback={<AdminFallback />}><AdminOrdersPage /></Suspense> },
      { path: 'users', element: <Suspense fallback={<AdminFallback />}><AdminUsersPage /></Suspense> },
      { path: 'website', element: <Suspense fallback={<AdminFallback />}><AdminWebsitePage /></Suspense> },
    ],
  },
  {
    path: '/checkout',
    element: <CheckoutPage />,
  },
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'collections', element: <CollectionDetailPage /> },
      { path: 'home-fragrance', element: <CollectionDetailPage /> },
      { path: 'bath-body-care', element: <CollectionDetailPage /> },
      { path: 'miniatures', element: <CollectionDetailPage /> },
      { path: 'shop', element: <ShopPage /> },
      { path: 'gift-sets', element: <CollectionDetailPage /> },
      { path: 'product/:slug', element: <ProductDetailPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: 'order-confirmation/:id', element: <OrderConfirmationPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
