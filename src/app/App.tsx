import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/features/auth'
import { QueryProvider } from './providers/QueryProvider'
import { router } from './router'

export function App() {
  return (
    <QueryProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryProvider>
  )
}
