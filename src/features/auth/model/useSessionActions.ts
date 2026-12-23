import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { sessionApi, sessionKeys } from '@/entities/session'
import { isApiError, tokenStore, type Login, type User } from '@/shared/api'
import type { TelegramWebApp } from '@/shared/telegram'
import { closeSession, forgetUserData, openSession } from './session'

type EraseOptions = { retryAfterLostReply: boolean }

// useSessionActions — вход, выход и удаление аккаунта. Каждое меняет пользователя в кэше ['me']
// и стирает данные прошлого (forgetUserData). miniApp — открыто ли в Telegram: там токен живёт в памяти.
export function useSessionActions(miniApp: TelegramWebApp | null) {
  const queryClient = useQueryClient()
  const inMiniApp = miniApp !== null

  // смена пользователя: данные прошлого стираем, нового кладём в ['me']
  const applyUser = useCallback(
    (user: User | null) => {
      forgetUserData(queryClient)
      queryClient.setQueryData(sessionKeys.me, user)
    },
    [queryClient],
  )

  const login = useMutation({
    mutationFn: (fn: () => Promise<Login>) => openSession(fn, { keepToken: inMiniApp }),
    onSuccess: (user) => {
      applyUser(user)
      // /api/me, начатый до входа, не должен перезаписать ['me'] ответом «никто»
      void queryClient.invalidateQueries({ queryKey: sessionKeys.me })
    },
  })
  // выход на сайте не удался (сервер не стёр куку) — остаёмся с тем же пользователем и данными
  const logout = useMutation({
    mutationFn: () => closeSession({ miniApp: inMiniApp }),
    onSuccess: () => applyUser(null),
  })
  // удаление аккаунта: сервер закрыл все сессии и стёр куку — дальше как после выхода
  const erase = useMutation({
    mutationFn: (opts: EraseOptions) =>
      sessionApi.deleteMe().catch((e: unknown) => {
        if (!(opts.retryAfterLostReply && isApiError(e, 'unauthorized'))) throw e
      }),
    onSuccess: () => {
      tokenStore.clear()
      applyUser(null)
    },
  })
  // согласие с политикой: сервер вернул пользователя с отметкой — кладём в ['me'], данные не трогаем
  const consent = useMutation({
    mutationFn: sessionApi.acceptPolicy,
    onSuccess: (user) => queryClient.setQueryData(sessionKeys.me, user),
  })
  return { login, logout, erase, consent }
}
