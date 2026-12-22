import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { tokenStore, type User } from '@/shared/api'
import { sessionKeys } from '../api/keys'

// dropSession — сервер ответил 401 посреди работы (сессия истекла или закрыта с другого устройства):
// токен забываем, в ['me'] — никто. RequireAuth уведёт на /login?next=… и вернёт на тот же экран после входа.
// Данные экрана не трогаем. Для запросов React Query вызывается сам (QueryProvider), руками — для остальных.
export function dropSession(queryClient: QueryClient) {
  tokenStore.clear()
  queryClient.setQueryData<User | null>(sessionKeys.me, null)
}

export function useDropSession() {
  const queryClient = useQueryClient()
  return useCallback(() => dropSession(queryClient), [queryClient])
}
