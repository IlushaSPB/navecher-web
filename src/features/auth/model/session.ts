import type { QueryClient } from '@tanstack/react-query'
import { sessionApi, sessionKeys } from '@/entities/session'
import { isApiError, NetworkError, tokenStore, type Login, type User } from '@/shared/api'
import { configKeys } from '@/shared/config'

// Сценарии сессии без React: что спросить у сервера и что сделать с токеном.

// openSession — вход любым способом. Сессию на сайте сервер кладёт в HttpOnly-куку;
// токен для Bearer запоминаем (в памяти) только в Mini App — keepToken.
export async function openSession(login: () => Promise<Login>, { keepToken }: { keepToken: boolean }): Promise<User> {
  const { token, user } = await login()
  if (keepToken && token) tokenStore.set(token)
  return user
}

// closeSession — выход. Токен забываем, даже если сервер недоступен.
export async function closeSession() {
  try {
    await sessionApi.logout()
  } catch {
    /* сессия всё равно закрывается локально */
  } finally {
    tokenStore.clear()
  }
}

// Что переживает смену пользователя: настройки сайта и сама сессия (['me'] наблюдает AuthProvider).
const SHARED_ROOTS: readonly unknown[] = [configKeys.all[0], sessionKeys.me[0]]

// forgetUserData — вход или выход: кэш запросов прошлого пользователя («Мой гардероб», обложки…) не должен
// достаться следующему. Неактивные запросы удаляем, активные сбрасываем — экран перезапросит их уже от нового.
export function forgetUserData(queryClient: QueryClient) {
  const isPrivate = (key: readonly unknown[]) => !SHARED_ROOTS.includes(key[0])
  queryClient.removeQueries({ predicate: (q) => isPrivate(q.queryKey) && !q.isActive() })
  void queryClient.resetQueries({ predicate: (q) => isPrivate(q.queryKey) })
}

const TOO_MANY = 'Слишком много попыток входа. Подождите минуту и попробуйте снова.'
const NOT_CONFIRMED = 'Telegram не подтвердил вход. Попробуйте ещё раз.'

// redirectErrorText — сервер вернул с входа через виджет на /login?error=<код>.
export function redirectErrorText(code: string | null): string | null {
  if (!code) return null
  if (code === 'too_many_requests') return TOO_MANY
  return code === 'auth' ? NOT_CONFIRMED : 'Не получилось войти. Попробуйте ещё раз.'
}

export function authErrorText(e: unknown): string {
  if (e instanceof NetworkError) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
  if (isApiError(e, 'too_many_requests')) return TOO_MANY
  if (isApiError(e, 'unauthorized') || isApiError(e, 'forbidden')) return NOT_CONFIRMED
  return 'Не получилось войти. Попробуйте ещё раз.'
}
