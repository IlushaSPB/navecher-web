import { request, type Login, type LoginState, type User } from '@/shared/api'

// Запросы сессии — обычные функции без React.

export const fetchMe = (signal?: AbortSignal) => request<User>('/api/me', { signal })

// Вход на сайте через виджет Telegram — не запросом, а переходом браузера на GET /api/auth/telegram
// (см. features/auth TelegramLoginButton): сервер ставит HttpOnly-куку и возвращает на страницу.
// До показа виджета — метка входа: без неё сервер переход не примет. Пока кука жива, метка та же.
export const fetchLoginState = (signal?: AbortSignal) =>
  request<LoginState>('/api/auth/telegram/state', { method: 'POST', signal })

export const loginWebApp = (initData: string) =>
  request<Login>('/api/auth/telegram/webapp', { method: 'POST', body: { initData } })

// Вход без Telegram — только локально, когда на сервере DEV_AUTH (иначе 404). Сессия — в куке.
export const loginDev = (tgId: number, firstName: string) =>
  request<Login>('/api/auth/dev', { method: 'POST', body: { tgId, firstName } })

export const logout = () => request<void>('/api/auth/logout', { method: 'POST' })

// deleteMe — удалить аккаунт (152-ФЗ). Идёт аренда — 409.
export const deleteMe = () => request<void>('/api/me', { method: 'DELETE' })

// acceptPolicy — согласие с текущей редакцией политики (экран согласия). Ответ — пользователь.
export const acceptPolicy = () => request<User>('/api/me/consent', { method: 'POST' })
