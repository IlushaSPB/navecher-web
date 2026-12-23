import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { tokenStore, type User } from '@/shared/api'
import { MOCK_TOKEN, MOCK_USER } from '@/shared/api/mocks/auth'
import { server } from '@/shared/api/mocks/node'
import { renderRoute } from '@/shared/test'
import { AuthProvider } from '../model/AuthProvider'
import { ConsentGate } from './ConsentGate'

const renderGate = () =>
  renderRoute(
    <AuthProvider>
      <ConsentGate>
        <p>Лента</p>
      </ConsentGate>
    </AuthProvider>,
  )

describe('ConsentGate — согласие с политикой', () => {
  beforeEach(() => tokenStore.set(MOCK_TOKEN))
  afterEach(() => tokenStore.clear())

  it('не соглашался — вместо экранов политика и «Принимаю»; после согласия — экраны', async () => {
    let consented = false
    server.use(
      http.get('/api/me', () => HttpResponse.json<User>({ ...MOCK_USER, consentRequired: !consented })),
      http.post('/api/me/consent', () => {
        consented = true
        return HttpResponse.json<User>({ ...MOCK_USER, consentRequired: false })
      }),
    )
    const { user } = renderGate()
    expect(await screen.findByRole('link', { name: /Политика обработки/ })).toHaveAttribute('href', '/privacy')
    expect(screen.queryByText('Лента')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Принимаю' }))
    expect(await screen.findByText('Лента')).toBeInTheDocument()
    expect(consented).toBe(true)
  })

  it('уже согласен — сразу экраны', async () => {
    renderGate()
    expect(await screen.findByText('Лента')).toBeInTheDocument()
  })
})
