import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '@/features/auth'
import { MOCK_LOGIN_STATE } from '@/shared/api/mocks/auth'
import { mockConfig } from '@/shared/api/mocks/config'
import { apiError } from '@/shared/api/mocks/respond'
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
    expect(script.dataset.authUrl).toBe(
      `${window.location.origin}/api/auth/telegram?next=%2Fprofile&state=${MOCK_LOGIN_STATE}`,
    )
    expect(script.hasAttribute('data-onauth')).toBe(false)
  })

  it('метку входа не выдали — виджет не показываем: без неё сервер переход не примет', async () => {
    server.use(
      http.get('/api/config', () => HttpResponse.json({ ...mockConfig(), botUsername: 'navecher_bot' })),
      http.post('/api/auth/telegram/state', () => apiError(429, 'too_many_requests', 'too many requests')),
    )
    const { container } = renderLogin('/login')
    expect(await screen.findByText(/Слишком много попыток входа/)).toBeInTheDocument()
    expect(container.querySelector('script[data-telegram-login]')).toBeNull()
  })

  it('сервер вернул с ?error=auth — показываем, что Telegram не подтвердил вход', async () => {
    renderLogin('/login?error=auth')
    expect(await screen.findByRole('alert')).toHaveTextContent('Telegram не подтвердил вход')
  })

  it('согласие с политикой обработки персональных данных — со ссылкой', async () => {
    renderLogin('/login')
    expect(await screen.findByRole('link', { name: 'политике' })).toHaveAttribute('href', '/privacy')
  })
})
