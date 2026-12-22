import type { QueryClient } from '@tanstack/react-query'
import { itemKeys } from '@/entities/item'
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

// closeSession — выход. В Mini App сессия — токен в памяти: забываем его, даже если сервер недоступен.
// На сайте сессия — HttpOnly-кука, стереть её может только сервер: ошибку пробрасываем,
// иначе экран покажет «вышли», а кука останется. 401 — сессии уже нет, это тоже выход.
export async function closeSession({ miniApp }: { miniApp: boolean }) {
  try {
    await sessionApi.logout()
  } catch (e) {
    if (!miniApp && !isApiError(e, 'unauthorized')) throw e
  } finally {
    tokenStore.clear()
  }
}

// isPublic — что переживает смену пользователя: настройки сайта, сама сессия (['me'] наблюдает AuthProvider)
// и каталог — он одинаков для всех. Всё остальное считаем личным: новый ключ по умолчанию стирается.
function isPublic([root, part]: readonly unknown[]) {
  if (root === configKeys.all[0] || root === sessionKeys.me[0]) return true
  return root === itemKeys.all[0] && part !== itemKeys.mine()[1]
}

// forgetUserData — вход или выход: кэш запросов прошлого пользователя («Мой гардероб», обложки…) не должен
// достаться следующему. Неактивные запросы удаляем, активные сбрасываем — экран перезапросит их уже от нового.
export function forgetUserData(queryClient: QueryClient) {
  const isPrivate = (key: readonly unknown[]) => !isPublic(key)
  queryClient.removeQueries({ predicate: (q) => isPrivate(q.queryKey) && !q.isActive() })
  void queryClient.resetQueries({ predicate: (q) => isPrivate(q.queryKey) })
}

const TOO_MANY = 'Слишком много попыток входа. Подождите минуту и попробуйте снова.'
const NOT_CONFIRMED = 'Telegram не подтвердил вход. Попробуйте ещё раз.'
// данные запуска Mini App живут сутки; после этого войти можно, только открыв приложение заново
export const RELAUNCH = 'Вход устарел. Закройте приложение и откройте его снова.'

// redirectErrorText — сервер вернул с входа через виджет на /login?error=<код>.
export function redirectErrorText(code: string | null): string | null {
  if (!code) return null
  if (code === 'too_many_requests') return TOO_MANY
  return code === 'auth' ? NOT_CONFIRMED : 'Не получилось войти. Попробуйте ещё раз.'
}

// needsRelaunch — Mini App: сервер не принял данные запуска (устарели), повтор входа не поможет.
export const needsRelaunch = (e: unknown, { miniApp }: { miniApp: boolean }) => miniApp && isApiError(e, 'unauthorized')

export function authErrorText(e: unknown, { miniApp }: { miniApp: boolean }): string {
  if (e instanceof NetworkError) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
  if (isApiError(e, 'too_many_requests')) return TOO_MANY
  if (needsRelaunch(e, { miniApp })) return RELAUNCH
  if (isApiError(e, 'unauthorized') || isApiError(e, 'forbidden')) return NOT_CONFIRMED
  return 'Не получилось войти. Попробуйте ещё раз.'
}
