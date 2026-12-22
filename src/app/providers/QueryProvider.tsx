import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { dropSession } from '@/entities/session'
import { createQueryClient } from '@/shared/api'

// QueryProvider — кэш запросов React Query на всё приложение; настройки по умолчанию — в createQueryClient.
// 401 на любой запрос — сессия кончилась: dropSession, и RequireAuth уводит на вход.
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => createQueryClient({ onUnauthorized: dropSession }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
