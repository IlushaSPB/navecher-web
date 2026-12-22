import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { tokenStore, type Deal } from '@/shared/api'
import { MOCK_TOKEN } from '@/shared/api/mocks/auth'
import { addDeal } from '@/shared/api/mocks/deal'
import { MOCK_USER } from '@/shared/api/mocks/auth'
import { MOCK_ITEMS as ITEMS } from '@/shared/api/mocks/catalog'
import { server } from '@/shared/api/mocks/node'
import { renderRoute } from '@/shared/test'
import { ChatsPage } from './ChatsPage'

describe('ChatsPage — мои сделки', () => {
  beforeEach(() => tokenStore.set(MOCK_TOKEN))

  it('идущие сделки — в «Сейчас» по дате вечера, каждая ведёт на свою страницу', async () => {
    const mine = addDeal({ itemId: ITEMS[1].id, day: '2030-01-10' }, MOCK_USER.id)
    renderRoute(<ChatsPage />)
    const now = await screen.findByRole('region', { name: 'Сейчас' })
    const links = within(now).getAllByRole('link')
    expect(links).toHaveLength(2)
    // входящий запрос из моков — через 3 дня, мой — в 2030-м: ближайший вечер сверху
    expect(links[1]).toHaveAttribute('href', `/deals/${mine?.id}`)
    expect(within(now).getAllByText('Ждём ответа')).toHaveLength(2)
  })
})

describe('ChatsPage — пусто и история', () => {
  beforeEach(() => tokenStore.set(MOCK_TOKEN))

  it('завершённые сделки — в «Историю»', async () => {
    const done: Deal = {
      id: 5,
      status: 'completed',
      day: '2030-01-10',
      message: '',
      role: 'renter',
      item: { id: ITEMS[0].id, title: 'Платье', photo: '', priceRent: 4000, deposit: 0, metro: '' },
      counterpart: { displayName: 'Мария', telegramUrl: null },
      actions: [],
      cancelledBy: null,
      createdAt: '2030-01-01T10:00:00Z',
      updatedAt: '2030-01-11T10:00:00Z',
    }
    server.use(http.get('/api/me/deals', () => HttpResponse.json({ deals: [done] })))
    renderRoute(<ChatsPage />)
    expect(await screen.findByRole('region', { name: 'История' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Сейчас' })).not.toBeInTheDocument()
  })

  it('сделок нет — предложение выбрать платье', async () => {
    server.use(http.get('/api/me/deals', () => HttpResponse.json({ deals: [] })))
    renderRoute(<ChatsPage />)
    expect(await screen.findByRole('link', { name: 'Выбрать платье' })).toHaveAttribute('href', '/')
  })
})
