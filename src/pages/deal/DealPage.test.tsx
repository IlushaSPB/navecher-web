import { cleanup, screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tokenStore } from '@/shared/api'
import { MOCK_TOKEN } from '@/shared/api/mocks/auth'
import { server } from '@/shared/api/mocks/node'
import { apiError } from '@/shared/api/mocks/respond'
import { renderRoute } from '@/shared/test'
import { DealPage } from './DealPage'

// В моках сделка 1 — входящий запрос: вошедшая — владелица, арендатор написала про свадьбу.
const renderDeal = (id = 1) => renderRoute(<DealPage />, { path: '/deals/:dealId', url: `/deals/${id}` })

// в jsdom нет blob:-адресов — подменяем URL на время теста
class BlobURL extends URL {
  static createObjectURL = () => 'blob:deal'
  static revokeObjectURL = () => undefined
}

describe('DealPage — сделка глазами владелицы', () => {
  beforeEach(() => {
    tokenStore.set(MOCK_TOKEN)
    vi.stubGlobal('URL', BlobURL)
  })

  // сначала размонтировать: фото освобождает blob:-адрес подменённым URL
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('запрос: сообщение арендатора, контактов ещё нет; «Свободно» подтверждает и открывает Telegram', async () => {
    const { user } = renderDeal()
    expect(await screen.findByText('Ждём ответа')).toBeInTheDocument()
    expect(screen.getByText(/Свадьба подруги/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Написать в Telegram' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Свободно — подтвердить' }))
    expect(await screen.findByText('Подтверждено')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Написать в Telegram' })).toHaveAttribute(
      'href',
      'https://t.me/anna_renter',
    )
    expect(screen.getByRole('button', { name: 'Отменить сделку' })).toBeInTheDocument()
  })

  it('«Занято» — только после подтверждения; «Не надо» возвращает кнопки', async () => {
    const { user } = renderDeal()
    await user.click(await screen.findByRole('button', { name: 'Занято' }))
    expect(screen.getByText(/Запрос закроется/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Не надо' }))
    expect(screen.getByRole('button', { name: 'Свободно — подтвердить' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Занято' }))
    await user.click(screen.getByRole('button', { name: 'Да, занято' }))
    expect(await screen.findByText('Вы ответили: занято.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Свободно|Занято/ })).not.toBeInTheDocument()
  })

  it('вторая сторона успела раньше (409) — объясняем и показываем, что сейчас', async () => {
    server.use(http.post('/api/deals/:id/actions', () => apiError(409, 'conflict', 'deal has changed')))
    const { user } = renderDeal()
    await user.click(await screen.findByRole('button', { name: 'Свободно — подтвердить' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Сделка успела измениться')
  })

  it('чужая или несуществующая сделка — 404', async () => {
    renderDeal(99)
    expect(await screen.findByText(/Такой сделки нет/)).toBeInTheDocument()
  })

  it('адрес не число — «нет такой сделки», без запроса к серверу', async () => {
    renderRoute(<DealPage />, { path: '/deals/:dealId', url: '/deals/abc' })
    expect(await screen.findByText(/Такой сделки нет/)).toBeInTheDocument()
  })

  it('фото платья сделки грузится с токеном', async () => {
    const { container } = renderDeal()
    await screen.findByText('Ждём ответа')
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^blob:/))
  })
})
