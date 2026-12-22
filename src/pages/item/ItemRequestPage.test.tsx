import { fireEvent, screen } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { tokenStore } from '@/shared/api'
import { MOCK_TOKEN } from '@/shared/api/mocks/auth'
import { MOCK_ITEMS as ITEMS } from '@/shared/api/mocks/catalog'
import { server } from '@/shared/api/mocks/node'
import { apiError } from '@/shared/api/mocks/respond'
import { localToday } from '@/shared/lib/date'
import { renderRoute } from '@/shared/test'
import { ItemRequestPage } from './ItemRequestPage'

const item = ITEMS.find((i) => !i.demo) ?? ITEMS[0]
const renderRequest = (query = `?date=${localToday()}`) =>
  renderRoute(<ItemRequestPage />, { path: '/items/:id/request', url: `/items/${item.id}/request${query}` })

describe('ItemRequestPage — запрос на вечер', () => {
  beforeEach(() => tokenStore.set(MOCK_TOKEN))

  it('пара слов и расчёт при встрече; после отправки — страница сделки', async () => {
    const { user, router } = renderRequest()
    expect(await screen.findByText('При встрече')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Пара слов владелице'), 'Выпускной, рост 165')
    await user.click(screen.getByRole('button', { name: 'Отправить запрос' }))
    await expect.poll(() => router.state.location.pathname).toMatch(/^\/deals\/\d+$/)
  })

  it('два касания подряд — один запрос', async () => {
    let posts = 0
    server.use(
      http.post('/api/deals', () => {
        posts++
        return apiError(409, 'conflict', 'request for this day is already sent')
      }),
    )
    renderRequest()
    const button = await screen.findByRole('button', { name: 'Отправить запрос' })
    const form = button.closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    await screen.findByRole('alert')
    expect(posts).toBe(1)
  })

  it('без даты — сначала выбрать вечер', async () => {
    renderRequest('')
    expect(await screen.findByRole('link', { name: 'свободные вечера' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Отправить запрос' })).not.toBeInTheDocument()
  })

  it.each([
    { name: 'вечер заняли', status: 409, code: 'conflict' as const, error: 'day is already booked', text: /уже занят/ },
    {
      name: 'повторный запрос',
      status: 409,
      code: 'conflict' as const,
      error: 'request for this day is already sent',
      text: /уже отправили/,
    },
    {
      name: 'много запросов',
      status: 429,
      code: 'too_many_requests' as const,
      error: 'too many requests today',
      text: /много запросов/,
    },
  ])('ошибка: $name', async ({ status, code, error, text }) => {
    server.use(http.post('/api/deals', () => apiError(status, code, error)))
    const { user } = renderRequest()
    await user.click(await screen.findByRole('button', { name: 'Отправить запрос' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })
})
