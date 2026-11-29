import type { Item, ListingRules, MyItem, NewItem } from '../../types'
import { CATEGORIES, ITEMS } from './items'
import { MOCK_USER } from './user'

// LISTING_RULES — правила формы «Разместить», как в /api/config → listing (internal/listing/rules.go).
// Моки — это поддельный сервер: правила проверки мок берёт отсюда же, а не пишет числа заново.
export const LISTING_RULES: ListingRules = {
  photosMin: 3,
  photosMax: 6,
  uploadMaxMb: 10,
  rentPercents: [10, 15, 20],
  depositPercents: [30, 50, 70],
  limits: {
    title: { min: 2, max: 80 },
    brand: { min: 0, max: 60 },
    notes: { min: 0, max: 1000 },
    metro: { min: 2, max: 60 },
    measurement: { min: 30, max: 250 },
    priceRetail: { min: 1000, max: 2_000_000 },
    priceRent: { min: 500, max: 100_000 },
    deposit: { min: 0, max: 2_000_000 },
  },
}

// Состояние моков размещения — в памяти вкладки (или файла тестов): загрузки, «Мой гардероб», снятые id.
const uploads = new Map<string, Blob>()
const used = new Set<string>()
let wardrobe: MyItem[] = []
const removed = new Set<number>()
// обложка вещи гардероба → id загрузки: её отдаёт /api/me/items/{id}/photo
const covers = new Map<number, string>()
// фото размещённых в каталог вещей → id загрузок: их отдаёт публичное /api/items/{id}/photos/{n}
const catalogPhotos = new Map<number, string[]>()
let nextId = 101

// resetListingMocks — начать с чистого гардероба (первое платье снова уйдёт на проверку).
export function resetListingMocks() {
  uploads.clear()
  used.clear()
  wardrobe = []
  removed.clear()
  covers.clear()
  catalogPhotos.clear()
  nextId = 101
}

const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')

export const uploadUrl = (id: string) => `/api/uploads/${id}`

// addMockUpload — сохранить картинку как загрузку; id можно задать (тесты), иначе случайный.
export function addMockUpload(blob: Blob, id = randomId()) {
  uploads.set(id, blob)
  return id
}

export const findUpload = (id: string) => uploads.get(id)

// uploadPreview — превью загрузки для формы: приложенную к вещи сервер больше не отдаёт (404).
export const uploadPreview = (id: string) => (used.has(id) ? undefined : uploads.get(id))

// catalogPhotoUrl — адрес фото вещи в каталоге, как у сервера.
export const catalogPhotoUrl = (itemId: number, n: number) => `/api/items/${itemId}/photos/${n}`

// catalogPhoto — n-е фото размещённой вещи; демо-вещи показывают встроенные картинки и сюда не ходят.
export function catalogPhoto(itemId: number, n: number) {
  const id = catalogPhotos.get(itemId)?.[n]
  return id ? uploads.get(id) : undefined
}

// uploadUsable — загрузка есть и ещё не приложена к вещи.
export const uploadUsable = (id: string) => uploads.has(id) && !used.has(id)

export const myItems = () => wardrobe

// myItemCover — id загрузки-обложки вещи гардероба; undefined — нет такой.
export const myItemCover = (id: number) => covers.get(id)

// addMyItem — разместить. Сервер держит вещь на проверке, пока у владелицы нет одобренной.
// Моки имитируют: админ одобрил первую вещь — она на проверке, следующие сразу в каталог (и в ленту моков).
export function addMyItem(body: NewItem): MyItem {
  const status = wardrobe.length === 0 && removed.size === 0 ? 'pending' : 'active'
  const id = nextId++
  body.photos.forEach((p) => used.add(p))
  const photos = body.photos.map((_, n) => catalogPhotoUrl(id, n))
  catalogPhotos.set(id, [...body.photos])
  if (body.photos[0]) covers.set(id, body.photos[0])
  const mine: MyItem = {
    id,
    title: body.title,
    brand: body.brand,
    size: body.size,
    priceRent: body.priceRent,
    photo: body.photos[0] ? `/api/me/items/${id}/photo` : '',
    status,
    rentals: 0,
    createdAt: new Date().toISOString(),
  }
  wardrobe = [mine, ...wardrobe]
  if (status === 'active') ITEMS.unshift(toCatalogItem(id, body, photos))
  return mine
}

// removeMyItem — снять: 'ok', 'gone' (уже снята) или 'missing' (нет такой).
export function removeMyItem(id: number): 'ok' | 'gone' | 'missing' {
  if (removed.has(id)) return 'gone'
  if (!wardrobe.some((i) => i.id === id)) return 'missing'
  wardrobe = wardrobe.filter((i) => i.id !== id)
  removed.add(id)
  covers.delete(id) // обложка снятой вещи — 404
  catalogPhotos.delete(id)
  const at = ITEMS.findIndex((i) => i.id === id)
  if (at >= 0) ITEMS.splice(at, 1)
  return 'ok'
}

const toCatalogItem = (id: number, b: NewItem, photos: string[]): Item => ({
  id,
  title: b.title,
  brand: b.brand,
  category: 'dress',
  categoryLabel: CATEGORIES.dress,
  size: b.size,
  color: b.color,
  condition: b.condition,
  timesWorn: 0,
  rentals: 0,
  priceRent: b.priceRent,
  priceRetail: b.priceRetail,
  deposit: b.deposit,
  measurements: { ...b.measurements, text: '' },
  notes: b.notes,
  metro: b.metro,
  photos,
  demo: false,
  owner: { displayName: MOCK_USER.firstName, rating: null, rentals: 0 },
})
