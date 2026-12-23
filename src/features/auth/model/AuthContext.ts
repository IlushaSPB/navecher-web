import { createContext, useContext } from 'react'
import type { User } from '@/shared/api'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export type AuthContextValue = {
  status: AuthStatus
  user: User | null
  error: string | null // почему не получилось войти — для экрана входа
  relaunch: boolean // Mini App: данные запуска устарели — войти можно, только открыв приложение заново
  loginWithMiniApp(): Promise<void>
  loginDev(): Promise<void>
  logout(): Promise<void> // на сайте отклоняется, если сервер не закрыл сессию
  // отклоняется ошибкой сервера (409 — идёт аренда); успех — как выход. retryAfterLostReply — прошлый запрос
  // ушёл, а ответ потерялся: тогда 401 значит, что аккаунт удалён тем запросом
  deleteAccount(opts?: { retryAfterLostReply: boolean }): Promise<void>
  acceptPolicy(): Promise<void> // согласие с текущей редакцией политики; отклоняется ошибкой сервера
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth: нет AuthProvider выше по дереву')
  return ctx
}
