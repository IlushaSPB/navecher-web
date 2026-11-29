import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '@/features/auth'
import { mockConfig } from '@/shared/api/mocks/config'
import { server } from '@/shared/api/mocks/node'
import { renderRoute } from '@/shared/test'
import { LoginPage } from './LoginPage'

const renderLogin = (url: string) =>
  renderRoute(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
    { path: '/login', url },
  )

describe('LoginPage — вход через виджет Telegram', () => {
  it('виджет уходит на /api/auth/telegram с проверенным next, без колбэка data-onauth', async () => {
    server.use(http.get('/api/config', () => HttpResponse.json({ ...mockConfig(), botUsername: 'navecher_bot' })))
    const { container } = renderLogin('/login?next=%2Fprofile')
    await waitFor(() => expect(container.querySelector('script[data-telegram-login]')).not.toBeNull())
    const script = container.querySelector<HTMLScriptElement>('script[data-telegram-login]')!
    expect(script.dataset.authUrl).toBe(`${window.location.origin}/api/auth/telegram?next=%2Fprofile`)
    expect(script.hasAttribute('data-onauth')).toBe(false)
  })

  it('сервер вернул с ?error=auth — показываем, что Telegram не подтвердил вход', async () => {
    renderLogin('/login?error=auth')
    expect(await screen.findByRole('alert')).toHaveTextContent('Telegram не подтвердил вход')
  })
})
