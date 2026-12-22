import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { tokenStore } from '@/shared/api'
import { MOCK_TOKEN, MOCK_USER } from '@/shared/api/mocks/auth'
import { server } from '@/shared/api/mocks/node'
import { apiError } from '@/shared/api/mocks/respond'
import type { TelegramWebApp } from '@/shared/telegram'
import { createQueryWrapper, createTestQueryClient } from '@/shared/test'
import { useAuth } from './AuthContext'
import { AuthProvider } from './AuthProvider'

function renderAuth(client: QueryClient = createTestQueryClient()) {
  const Query = createQueryWrapper(client)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Query>
      <AuthProvider>{children}</AuthProvider>
    </Query>
  )
  return renderHook(() => ({ auth: useAuth(), client: useQueryClient() }), { wrapper }).result
}

// в localStorage после входа не должно быть ничего похожего на токен сессии
const storedValues = () => Object.keys(localStorage).map((k) => localStorage.getItem(k) ?? '')

describe('AuthProvider на сайте — сессия в HttpOnly-куке', () => {
  it('без куки — аноним; вход для разработки — пользователь без токена в JS; выход — снова аноним', async () => {
    const r = renderAuth()
    expect(r.current.auth.status).toBe('loading')
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))

    await act(() => r.current.auth.loginDev())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    expect(r.current.auth).toMatchObject({ error: null, user: { firstName: 'Тест' } })
    expect(tokenStore.get()).toBeNull()
    expect(storedValues()).not.toContain(MOCK_TOKEN)

    await act(() => r.current.auth.logout())
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    expect(r.current.auth.user).toBeNull()
  })

  it('кука осталась с прошлого раза — сессия восстанавливается по /api/me', async () => {
    const first = renderAuth()
    await waitFor(() => expect(first.current.auth.status).toBe('anonymous'))
    await act(() => first.current.auth.loginDev())
    await waitFor(() => expect(first.current.auth.status).toBe('authenticated'))

    // «перезагрузка»: новый кэш, токена в памяти нет — только кука
    const second = renderAuth()
    await waitFor(() => expect(second.current.auth.status).toBe('authenticated'))
    expect(second.current.auth.user?.tgId).toBe(MOCK_USER.tgId)
  })

  it('выход стирает кэш прошлого пользователя, настройки сайта остаются', async () => {
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    await act(() => r.current.auth.loginDev())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    const { client } = r.current
    client.setQueryData(['items', 'mine'], [{ id: 1 }])
    client.setQueryData(['auth-image', '/api/me/items/1/photo'], new Blob(['x']))
    client.setQueryData(['config'], { brand: 'NAVECHER' })

    await act(() => r.current.auth.logout())
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    expect(client.getQueryData(['items', 'mine'])).toBeUndefined()
    expect(client.getQueryData(['auth-image', '/api/me/items/1/photo'])).toBeUndefined()
    expect(client.getQueryData(['config'])).toEqual({ brand: 'NAVECHER' })
  })

  it('сервер не закрыл сессию (500) — остаёмся с пользователем и его данными', async () => {
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    await act(() => r.current.auth.loginDev())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    r.current.client.setQueryData(['items', 'mine'], [{ id: 1 }])
    server.use(http.post('/api/auth/logout', () => apiError(500, 'internal', 'boom')))

    await act(() => expect(r.current.auth.logout()).rejects.toThrow())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    expect(r.current.client.getQueryData(['items', 'mine'])).toEqual([{ id: 1 }])
  })

  it('смена пользователя не трогает публичный каталог', async () => {
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    r.current.client.setQueryData(['items', 'detail', 5], { id: 5 })
    await act(() => r.current.auth.loginDev())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    expect(r.current.client.getQueryData(['items', 'detail', 5])).toEqual({ id: 5 })
  })

  it('вход стирает данные, закэшированные до него', async () => {
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    r.current.client.setQueryData(['items', 'mine'], [{ id: 99 }])
    await act(() => r.current.auth.loginDev())
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    expect(r.current.client.getQueryData(['items', 'mine'])).toBeUndefined()
  })
})

describe('AuthProvider в Mini App — вход по initData, токен только в памяти', () => {
  afterEach(() => {
    delete window.Telegram
  })

  const openMiniApp = () => {
    window.Telegram = { WebApp: { initData: 'query_id=1&hash=abc' } as TelegramWebApp }
  }

  it('до ответа на вход по initData старый токен не уходит; после входа — Bearer из памяти', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.post('/api/auth/telegram/webapp', ({ request }) => {
        seen.push(request.headers.get('Authorization'))
        return HttpResponse.json({ token: MOCK_TOKEN, user: MOCK_USER })
      }),
    )
    tokenStore.set('stale-token-of-another-account')
    openMiniApp()

    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('authenticated'))
    expect(seen).toEqual([null])
    expect(tokenStore.get()).toBe(MOCK_TOKEN)
    expect(storedValues()).not.toContain(MOCK_TOKEN)
  })

  it('429 при входе — понятный текст по-русски', async () => {
    server.use(
      http.post('/api/auth/telegram/webapp', () => apiError(429, 'too_many_requests', 'too many login attempts')),
    )
    openMiniApp()
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    expect(r.current.auth.error).toMatch(/Слишком много попыток/)
    expect(tokenStore.get()).toBeNull()
  })

  it('данные запуска устарели (401) — повтор не поможет, предлагаем открыть заново', async () => {
    server.use(http.post('/api/auth/telegram/webapp', () => apiError(401, 'unauthorized', 'init data expired')))
    openMiniApp()
    const r = renderAuth()
    await waitFor(() => expect(r.current.auth.status).toBe('anonymous'))
    expect(r.current.auth).toMatchObject({
      relaunch: true,
      error: expect.stringMatching(/откройте его снова/) as string,
    })
  })
})
