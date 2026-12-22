import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { dropSession, sessionKeys } from '@/entities/session'
import { tokenStore, type User as SessionUser } from '@/shared/api'
import type { DraftStore } from '../model/draftStore'
import { MOCK_TOKEN, MOCK_USER } from '@/shared/api/mocks/auth'
import { addMockUpload, myItems, resetListingMocks } from '@/shared/api/mocks/listing'
import { server } from '@/shared/api/mocks/node'
import { apiError } from '@/shared/api/mocks/respond'
import { createTestQueryClient, renderRoute } from '@/shared/test'
import { draftSessionFor } from '../model/draftSession'
import { ListingDetailsForm } from './ListingDetailsForm'

// без AuthProvider пользователя в кэше нет — форма работает с черновиком «без входа»
const { store: listingDraft } = draftSessionFor(null)

// черновик после шага 1: три загруженных фото
function seedPhotos(store: DraftStore = listingDraft) {
  for (const n of [1, 2, 3]) {
    const id = addMockUpload(new Blob(['jpeg'], { type: 'image/jpeg' }), `upload_test_${n}_abcdef`)
    store.addPhoto(`k${n}`)
    store.resolvePhoto(`k${n}`, { id, url: `/api/uploads/${id}` })
  }
}

function renderForm() {
  const client = createTestQueryClient()
  const view = renderRoute(<ListingDetailsForm username="maria_v" />, { client })
  return { ...view, client }
}

type User = ReturnType<typeof renderForm>['user']

async function fillForm(user: User) {
  await user.type(screen.getByLabelText('Название'), 'Атласное платье с разрезом')
  await user.type(screen.getByLabelText('Бренд'), 'Rasario')
  await user.click(within(screen.getByRole('group', { name: 'Размер' })).getByRole('button', { name: 'S' }))
  await user.click(await screen.findByRole('button', { name: 'Чёрный' }))
  await user.type(screen.getByLabelText('Грудь'), '86')
  await user.click(screen.getByRole('button', { name: '1–2 выхода' }))
  await user.type(screen.getByLabelText('Цена в магазине, ₽'), '30000')
  await user.type(screen.getByLabelText('Метро для встречи'), 'Кропоткинская')
}

describe('ListingDetailsForm — шаг 2 «Детали и цена»', () => {
  beforeEach(() => {
    resetListingMocks()
    listingDraft.clear()
    tokenStore.set(MOCK_TOKEN)
    seedPhotos()
  })

  it('заполнили и опубликовали: первое платье уходит на проверку, черновик стёрт', async () => {
    const { user } = renderForm()
    expect(screen.getByText('@maria_v')).toBeInTheDocument()
    await fillForm(user)

    // подсказки от цены в магазине: 15% советуем, залог 50%
    const rent = screen.getByRole('group', { name: 'Аренда за вечер' })
    expect(within(rent).getByRole('button', { name: /4\s500 ₽.*советуем/ })).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(screen.getByRole('group', { name: 'Залог' })).getByRole('button', { name: /15\s000 ₽/ }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }))
    await waitFor(() => expect(listingDraft.getPublished()).toEqual({ id: 101, status: 'pending' }))
    expect(myItems()[0]).toMatchObject({ title: 'Атласное платье с разрезом', size: 'S', priceRent: 4500 })
    expect(listingDraft.getSnapshot().photos).toEqual([])
  })

  it('экран закрыли во время публикации — черновик всё равно стёрт, итог сохранён', async () => {
    server.use(
      http.post('/api/me/items', async () => {
        await delay(50)
        return HttpResponse.json({ id: 555, status: 'active' }, { status: 201 })
      }),
    )
    const { user, unmount } = renderForm()
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Опубликовать' }))
    unmount()
    await waitFor(() => expect(listingDraft.getPublished()).toEqual({ id: 555, status: 'active' }))
    expect(listingDraft.getSnapshot().fields.title).toBe('')
  })

  it('пустая форма — ошибки у полей, фокус на первом, запрос не уходит', async () => {
    const { user } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Опубликовать' }))
    expect(await screen.findByText('Название — от 2 до 80 символов')).toBeInTheDocument()
    expect(screen.getByText('Выберите размер')).toBeInTheDocument()
    expect(screen.getByText('Укажите метро — от 2 до 60 символов')).toBeInTheDocument()
    expect(screen.getByText(/Проверьте поля: \d+/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Название')).toHaveFocus())
    expect(listingDraft.getPublished()).toBeNull()
  })

  it('дешёвое платье: советуемая аренда не ниже 500 ₽', async () => {
    const { user } = renderForm()
    await user.type(screen.getByLabelText('Цена в магазине, ₽'), '3000')
    const rent = screen.getByRole('group', { name: 'Аренда за вечер' })
    expect(within(rent).getByRole('button', { name: /^500 ₽.*советуем/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('сессия кончилась (401) — вход заново, черновик на месте', async () => {
    server.use(http.post('/api/me/items', () => apiError(401, 'unauthorized', 'not signed in')))
    // вошедший пользователь: у него свой черновик
    const mine = draftSessionFor(MOCK_USER.id).store
    mine.clear()
    seedPhotos(mine)
    const client = createTestQueryClient({ onUnauthorized: dropSession })
    client.setQueryData<SessionUser>(sessionKeys.me, MOCK_USER)
    const { user } = renderRoute(<ListingDetailsForm username="maria_v" />, { client })
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Опубликовать' }))
    await waitFor(() => expect(client.getQueryData(sessionKeys.me)).toBeNull())
    expect(tokenStore.get()).toBeNull()
    expect(mine.getSnapshot()).toMatchObject({ fields: { title: 'Атласное платье с разрезом' } })
    expect(mine.getSnapshot().photos).toHaveLength(3)
  })

  it('ошибки сервера по полям показываются у полей; устаревшие фото — заново на шаге 1', async () => {
    server.use(
      http.post('/api/me/items', () =>
        apiError(400, 'validation', 'invalid item', { 'measurements.bust': 'must be 30-250', photos: 'used upload' }),
      ),
    )
    const { user } = renderForm()
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Опубликовать' }))
    expect(await screen.findByText('От 30 до 250 см')).toBeInTheDocument()
    expect(screen.getByText(/Фото устарели/)).toBeInTheDocument()
    // все фото — заново (шаг 2 уведёт на шаг 1), поля сохранены
    expect(listingDraft.getSnapshot().photos).toEqual([])
    expect(listingDraft.droppedCount()).toBe(3)
    expect(listingDraft.getSnapshot().fields.metro).toBe('Кропоткинская')
    expect(listingDraft.getPublished()).toBeNull()
  })
})
