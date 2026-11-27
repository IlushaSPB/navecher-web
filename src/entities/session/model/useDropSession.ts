import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { tokenStore, type User } from '@/shared/api'
import { sessionKeys } from '../api/keys'

// useDropSession — сервер ответил 401 посреди работы (токен протух): токен забываем, в ['me'] — никто.
// RequireAuth тогда уведёт на /login?next=… и вернёт на тот же экран после входа. Данные экрана не трогаем.
export function useDropSession() {
  const queryClient = useQueryClient()
  return useCallback(() => {
    tokenStore.clear()
    queryClient.setQueryData<User | null>(sessionKeys.me, null)
  }, [queryClient])
}
