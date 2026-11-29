import { request, type Login, type User } from '@/shared/api'

// Запросы сессии — обычные функции без React.

export const fetchMe = (signal?: AbortSignal) => request<User>('/api/me', { signal })

// Вход на сайте через виджет Telegram — не запросом, а переходом браузера на GET /api/auth/telegram
// (см. features/auth TelegramLoginButton): сервер ставит HttpOnly-куку и возвращает на страницу.

export const loginWebApp = (initData: string) =>
  request<Login>('/api/auth/telegram/webapp', { method: 'POST', body: { initData } })

// Вход без Telegram — только локально, когда на сервере DEV_AUTH (иначе 404). Сессия — в куке.
export const loginDev = (tgId: number, firstName: string) =>
  request<Login>('/api/auth/dev', { method: 'POST', body: { tgId, firstName } })

export const logout = () => request<void>('/api/auth/logout', { method: 'POST' })
