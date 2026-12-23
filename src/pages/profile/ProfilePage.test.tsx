import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/features/auth'
import { tokenStore, type MyItem } from '@/shared/api'
import { MOCK_TOKEN, MOCK_USER } from '@/shared/api/mocks/auth'
import { apiError } from '@/shared/api/mocks/respond'
import { server } from '@/shared/api/mocks/node'
import { renderRoute } from '@/shared/test'
import { ProfilePage } from './ProfilePage'

const item = (id: number, title: string, status: MyItem['status']): MyItem => ({
  id,
  title,
  brand: 'Rasario',
  size: 'S',
  priceRent: 4500,
  photo: `/api/uploads/cover_${id}`,
  status,
  rentals: 0,
  createdAt: '2026-11-20T10:00:00Z',
})

let wardrobe: MyItem[] = []
const deleted: number[] = []

// гардероб на сервере: список и «Снять»
const wardrobeHandlers = [
  http.get('/api/me/items', () => HttpResponse.json({ items: wardrobe })),
  // обложка только владелице: без токена — 401
  http.get('/api/uploads/:id', ({ request }) =>
    request.headers.get('Authorization') === `Bearer ${MOCK_TOKEN}`
      ? new HttpResponse(new Blob(['jpeg'], { type: 'image/jpeg' }))
      : new HttpResponse(null, { status: 401 }),
  ),
  http.delete('/api/me/items/:id', ({ params }) => {
    deleted.push(Number(params.id))
    wardrobe = wardrobe.filter((i) => i.id !== Number(params.id))
    return new HttpResponse(null, { status: 204 })
  }),
]

// в jsdom нет blob:-адресов — подменяем URL на время теста
class BlobURL extends URL {
  static createObjectURL = () => 'blob:cover'
  static revokeObjectURL = () => undefined
}

const renderProfile = () =>
  renderRoute(
    <AuthProvider>
      <ProfilePage />
    </AuthProvider>,
  )

describe('ProfilePage — «Мой гардероб»', () => {
  beforeEach(() => {
    tokenStore.set(MOCK_TOKEN)
    deleted.length = 0
    wardrobe = [
      item(3, 'Бархатное платье', 'pending'),
      item(2, 'Платье с баской', 'active'),
      item(1, 'Кружевное', 'rejected'),
    ]
    server.use(...wardrobeHandlers)
    vi.stubGlobal('URL', BlobURL)
  })

  // сначала размонтировать: обложки освобождают blob:-адреса подменённым URL
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('показывает платья со статусами; в каталоге — ссылка на платье', async () => {
    renderProfile()
    expect(await screen.findByText('Профиль · Тест')).toBeInTheDocument()
    const rows = await screen.findAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(within(rows[0]).getByText('На проверке')).toBeInTheDocument()
    expect(within(rows[1]).getByText('В каталоге')).toBeInTheDocument()
    expect(within(rows[1]).getByRole('link')).toHaveAttribute('href', '/items/2')
    expect(within(rows[2]).getByText('Не прошло проверку')).toBeInTheDocument()
    expect(within(rows[2]).getByRole('button', { name: 'Снять «Кружевное»' })).toBeInTheDocument()
    expect(within(rows[0]).getByText(/S · 4\s500 ₽ \/ вечер/)).toBeInTheDocument()

    // обложки гардероба отдаются только владелице — все грузятся с токеном через blob:
    const cover = (row: HTMLElement) => row.querySelector('img')?.getAttribute('src')
    await waitFor(() => expect(cover(rows[0])).toBe('blob:cover'))
    await waitFor(() => expect(cover(rows[1])).toBe('blob:cover'))
    expect(cover(rows[2])).toBe('blob:cover')
  })

  it('«Снять» с подтверждением убирает платье', async () => {
    const { user } = renderProfile()
    await user.click(await screen.findByRole('button', { name: 'Снять «Платье с баской»' }))
    await user.click(screen.getByRole('button', { name: 'Да, снять' }))
    await waitFor(() => expect(screen.queryByText('Платье с баской')).not.toBeInTheDocument())
    expect(deleted).toEqual([2])
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('отклонённое платье тоже можно снять; фокус — на подтверждение и обратно', async () => {
    const { user } = renderProfile()
    const removeButton = await screen.findByRole('button', { name: 'Снять «Кружевное»' })
    await user.click(removeButton)
    expect(screen.getByText('Убрать платье из гардероба?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Да, снять' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Отмена' }))
    expect(screen.getByRole('button', { name: 'Снять «Кружевное»' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Снять «Кружевное»' }))
    await user.click(screen.getByRole('button', { name: 'Да, снять' }))
    await waitFor(() => expect(screen.queryByText('Кружевное')).not.toBeInTheDocument())
    expect(deleted).toEqual([1])
  })

  it('удалить аккаунт — только после подтверждения; идёт аренда — понятный отказ', async () => {
    server.use(http.delete('/api/me', () => apiError(409, 'conflict', 'user has an active rental')))
    const { user } = renderProfile()
    await user.click(await screen.findByRole('button', { name: 'Удалить аккаунт' }))
    expect(screen.getByText(/Отменить удаление нельзя/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Да, удалить аккаунт' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Да, удалить аккаунт' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Сейчас идёт аренда')
  })

  it('удаление аккаунта стирает избранное на устройстве', async () => {
    let deleted = false
    server.use(
      http.delete('/api/me', () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    localStorage.setItem(`nv_favorites:${MOCK_USER.id}`, '[1,2]')
    const { user } = renderProfile()
    await user.click(await screen.findByRole('button', { name: 'Удалить аккаунт' }))
    await user.click(screen.getByRole('button', { name: 'Да, удалить аккаунт' }))
    await waitFor(() => expect(deleted).toBe(true))
    await waitFor(() => expect(localStorage.getItem(`nv_favorites:${MOCK_USER.id}`)).toBeNull())
  })

  it('ответ на удаление потерялся, а повтор получил 401 — аккаунт удалён первым запросом', async () => {
    let calls = 0
    server.use(
      http.delete('/api/me', () => {
        calls++
        return calls === 1 ? HttpResponse.error() : apiError(401, 'unauthorized', 'unauthorized')
      }),
    )
    localStorage.setItem(`nv_favorites:${MOCK_USER.id}`, '[1,2]')
    const { user } = renderProfile()
    await user.click(await screen.findByRole('button', { name: 'Удалить аккаунт' }))
    await user.click(screen.getByRole('button', { name: 'Да, удалить аккаунт' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Нет связи')
    await user.click(screen.getByRole('button', { name: 'Да, удалить аккаунт' }))
    await waitFor(() => expect(localStorage.getItem(`nv_favorites:${MOCK_USER.id}`)).toBeNull())
    expect(calls).toBe(2)
  })

  it('пустой гардероб — предложение сдать платье', async () => {
    wardrobe = []
    renderProfile()
    expect(await screen.findByRole('link', { name: 'Сдать платье' })).toHaveAttribute('href', '/place')
  })
})
