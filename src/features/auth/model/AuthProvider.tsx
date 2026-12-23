import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { sessionApi, useMe } from '@/entities/session'
import { tokenStore, type Login, type User } from '@/shared/api'
import { getMiniApp } from '@/shared/telegram'
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext'
import { authErrorText, needsRelaunch } from './session'
import { useSessionActions } from './useSessionActions'

// тестовый пользователь для входа без Telegram (DEV_AUTH на сервере)
const DEV_USER = { tgId: 1001, firstName: 'Тест' }

const ignore = () => undefined

type StatusInput = { user: User | null | undefined; settled: boolean; busy: boolean }

// пока сессия не выяснена или идёт вход/выход — loading
function authStatus({ user, settled, busy }: StatusInput): AuthStatus {
  if (busy || !settled) return 'loading'
  return user ? 'authenticated' : 'anonymous'
}

// AuthProvider — сессия пользователя. В мини-аппе входит сам по initData при каждом запуске (токен — только в памяти),
// на сайте — восстанавливает по /api/me с HttpOnly-кукой. Вход на сайте — переходом виджета на /api/auth/telegram.
// Пользователь живёт в кэше ['me']: вход, выход, удаление аккаунта и согласие с политикой (useSessionActions)
// кладут туда результат.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [miniApp] = useState(getMiniApp)
  const me = useMe({ enabled: !miniApp })
  const { login, logout, erase, consent } = useSessionActions(miniApp)
  const { mutateAsync: loginAsync, reset: resetLogin } = login

  // ошибка входа остаётся в login.error — наружу промис всегда успешный
  const signIn = useCallback((fn: () => Promise<Login>) => loginAsync(fn).then(ignore, ignore), [loginAsync])

  // до ответа на вход по initData никакой токен не отправляем — даже если он остался от другого аккаунта
  const loginWithMiniApp = useCallback(async () => {
    if (!miniApp) return
    tokenStore.clear()
    await signIn(() => sessionApi.loginWebApp(miniApp.initData))
  }, [miniApp, signIn])

  useEffect(() => {
    if (miniApp) void loginWithMiniApp()
  }, [miniApp, loginWithMiniApp])

  const status = authStatus({
    user: me.data,
    settled: me.data !== undefined || me.isError || login.isError,
    busy: login.isPending || logout.isPending,
  })
  const user = me.data ?? null
  const error = login.error ? authErrorText(login.error, { miniApp: miniApp !== null }) : null
  const relaunch = needsRelaunch(login.error, { miniApp: miniApp !== null })
  const { mutateAsync: logoutAsync } = logout
  const { mutateAsync: eraseAsync } = erase
  const { mutateAsync: consentAsync } = consent

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      error,
      relaunch,
      loginWithMiniApp,
      loginDev: () => signIn(() => sessionApi.loginDev(DEV_USER.tgId, DEV_USER.firstName)),
      logout: async () => {
        resetLogin()
        await logoutAsync()
      },
      deleteAccount: (opts = { retryAfterLostReply: false }) => eraseAsync(opts),
      acceptPolicy: async () => {
        await consentAsync()
      },
    }),
    [status, user, error, relaunch, loginWithMiniApp, signIn, resetLogin, logoutAsync, eraseAsync, consentAsync],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
