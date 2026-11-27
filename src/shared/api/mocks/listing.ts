import { http, HttpResponse } from 'msw'
import type { CreatedItem, MyItem, NewItem, Upload } from '../types'
import {
  addMockUpload,
  addMyItem,
  catalogPhoto,
  findUpload,
  LISTING_RULES,
  myItemCover,
  myItems,
  removeMyItem,
  uploadPreview,
  uploadUrl,
  uploadUsable,
} from './fixtures/listing'
import { apiError, isSignedIn, readId } from './respond'

const SIZES = ['XS', 'S', 'M', 'L', 'XL']
const COLORS = ['black', 'white', 'berry', 'pink', 'blue', 'green', 'beige', 'silver']
const CONDITIONS = ['new_tag', 'worn_few', 'has_flaws']
const MEASURES = ['bust', 'waist', 'hips', 'length'] as const

const between = (v: unknown, min: number, max: number) => Number.isInteger(v) && Number(v) >= min && Number(v) <= max
// длины, как у сервера, — в символах Unicode, а не в UTF-16
const chars = (v: string) => [...v.trim()].length
const textLen = (v: unknown, min: number, max: number) => typeof v === 'string' && chars(v) >= min && chars(v) <= max

// normalize — что сервер правит до проверки: размер — верхним регистром, «м.» перед станцией убирает.
function normalize(b: Partial<NewItem>): Partial<NewItem> {
  return {
    ...b,
    size: typeof b.size === 'string' ? (b.size.trim().toUpperCase() as NewItem['size']) : b.size,
    metro: typeof b.metro === 'string' ? b.metro.trim().replace(/^м\.\s*/i, '') : b.metro,
  }
}

type Check = [field: string, ok: boolean, reason: string]

// validate — те же правила, что у сервера; ключи ошибок — как в теле запроса.
function validate(b: Partial<NewItem>): Record<string, string> {
  const photos = Array.isArray(b.photos) ? b.photos : []
  const { photosMin, photosMax } = LISTING_RULES
  const checks: Check[] = [
    ['photos', photos.length >= photosMin && photos.length <= photosMax, `need ${photosMin}-${photosMax} photos`],
    ['photos', new Set(photos).size === photos.length, 'duplicate upload'],
    ['photos', photos.every(uploadUsable), 'unknown or used upload'],
    ['title', textLen(b.title, 2, 80), 'must be 2-80 characters'],
    ['brand', typeof b.brand === 'string' && chars(b.brand) <= 60, 'must be at most 60 characters'],
    ['size', SIZES.includes(String(b.size)), 'unknown size'],
    ['color', COLORS.includes(String(b.color)), 'unknown color'],
    ['condition', CONDITIONS.includes(String(b.condition)), 'unknown condition'],
    ['notes', typeof b.notes === 'string' && chars(b.notes) <= 1000, 'must be at most 1000 characters'],
    ['notes', b.condition !== 'has_flaws' || textLen(b.notes, 1, 1000), 'required for has_flaws'],
    ['priceRetail', between(b.priceRetail, 1000, 2_000_000), 'must be 1000-2000000'],
    ['priceRent', between(b.priceRent, 500, 100_000), 'must be 500-100000'],
    ['deposit', between(b.deposit, 0, 2_000_000), 'must be 0-2000000'],
    ['metro', textLen(b.metro, 2, 60), 'must be 2-60 characters'],
    ...MEASURES.map((k): Check => {
      const v = b.measurements?.[k] ?? null
      return [`measurements.${k}`, v === null || between(v, 30, 250), 'must be 30-250 or null']
    }),
  ]
  const fields: Record<string, string> = {}
  for (const [field, ok, reason] of checks) if (!ok && !fields[field]) fields[field] = reason
  return fields
}

const unauthorized = () => apiError(401, 'unauthorized', 'not signed in')

export const listingHandlers = [
  http.post('/api/uploads', async ({ request }) => {
    if (!isSignedIn(request)) return unauthorized()
    const file = (await request.formData()).get('file')
    if (!(file instanceof Blob) || file.size === 0) {
      return apiError(400, 'validation', 'invalid upload', { file: 'required image' })
    }
    if (file.size > LISTING_RULES.uploadMaxMb * 1024 * 1024) return apiError(413, 'too_large', 'file too large')
    const id = addMockUpload(file)
    return HttpResponse.json<Upload>({ id, url: uploadUrl(id) }, { status: 201 })
  }),

  // Превью — только автору (с токеном); загрузку, уже приложенную к вещи, сервер не отдаёт — 404.
  http.get('/api/uploads/:id', ({ request, params }) => {
    if (!isSignedIn(request)) return unauthorized()
    const blob = uploadPreview(String(params.id))
    if (!blob) return apiError(404, 'not_found', 'upload not found')
    return new HttpResponse(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } })
  }),

  // Публичные фото размещённых вещей — по адресу, как у сервера; демо-вещи сюда не ходят (у них data:).
  http.get('/api/items/:id/photos/:n', ({ params }) => {
    const blob = catalogPhoto(readId(params.id) ?? 0, Number(params.n))
    if (!blob) return apiError(404, 'not_found', 'photo not found')
    return new HttpResponse(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } })
  }),

  http.get('/api/me/items', ({ request }) =>
    isSignedIn(request) ? HttpResponse.json<{ items: MyItem[] }>({ items: myItems() }) : unauthorized(),
  ),

  http.get('/api/me/items/:id/photo', ({ request, params }) => {
    if (!isSignedIn(request)) return unauthorized()
    const upload = myItemCover(readId(params.id) ?? 0)
    const blob = upload ? findUpload(upload) : undefined
    if (!blob) return apiError(404, 'not_found', 'photo not found')
    return new HttpResponse(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } })
  }),

  http.post('/api/me/items', async ({ request }) => {
    if (!isSignedIn(request)) return unauthorized()
    const body = normalize((await request.json()) as Partial<NewItem>)
    const fields = validate(body)
    if (Object.keys(fields).length) return apiError(400, 'validation', 'invalid item', fields)
    const { id, status } = addMyItem(body as NewItem)
    return HttpResponse.json<CreatedItem>({ id, status: status === 'active' ? 'active' : 'pending' }, { status: 201 })
  }),

  http.delete('/api/me/items/:id', ({ request, params }) => {
    if (!isSignedIn(request)) return unauthorized()
    const result = removeMyItem(readId(params.id) ?? 0)
    if (result === 'gone') return apiError(409, 'conflict', 'item is already removed')
    if (result === 'missing') return apiError(404, 'not_found', 'item not found')
    return new HttpResponse(null, { status: 204 })
  }),
]

// Для тестов: загрузки, гардероб и сброс состояния моков размещения.
export { addMockUpload, myItems, resetListingMocks } from './fixtures/listing'
