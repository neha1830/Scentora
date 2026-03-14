/**
 * Route configuration
 */

import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { MainLayout } from '../components/layout/MainLayout'
import { HomePage } from '../pages/HomePage'
import { ROUTES } from '../config/constants'

const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
