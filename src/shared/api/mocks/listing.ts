import { http, HttpResponse } from 'msw'
import type { CreatedItem, MyItem, NewItem, Range, Upload } from '../types'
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
import { mockConfig } from './config'
import { apiError, isSignedIn, readId } from './respond'

const CONDITIONS = ['new_tag', 'worn_few', 'has_flaws']
const MEASURES = ['bust', 'waist', 'hips', 'length'] as const

const between = (v: unknown, { min, max }: Range) => Number.isInteger(v) && Number(v) >= min && Number(v) <= max
// длины, как у сервера, — в символах Unicode, а не в UTF-16
const chars = (v: string) => [...v.trim()].length
const textLen = (v: unknown, range: Range) => typeof v === 'string' && between(chars(v), range)
const range = (r: Range) => `${r.min}-${r.max}`

// normalize — что сервер правит до проверки: размер — верхним регистром, «м.» перед станцией убирает.
function normalize(b: Partial<NewItem>): Partial<NewItem> {
  return {
    ...b,
    size: typeof b.size === 'string' ? (b.size.trim().toUpperCase() as NewItem['size']) : b.size,
    metro: typeof b.metro === 'string' ? b.metro.trim().replace(/^м\.\s*/i, '') : b.metro,
  }
}

type Check = [field: string, ok: boolean, reason: string]

// validate — те же правила, что у сервера (пределы — LISTING_RULES); ключи ошибок — как в теле запроса.
function validate(b: Partial<NewItem>): Record<string, string> {
  const photos = Array.isArray(b.photos) ? b.photos : []
  const { photosMin, photosMax, limits } = LISTING_RULES
  const { sizesAll, colors } = mockConfig()
  const checks: Check[] = [
    ['photos', between(photos.length, { min: photosMin, max: photosMax }), `need ${photosMin}-${photosMax} photos`],
    ['photos', new Set(photos).size === photos.length, 'duplicate upload'],
    ['photos', photos.every(uploadUsable), 'unknown or used upload'],
    ['title', textLen(b.title, limits.title), `must be ${range(limits.title)} characters`],
    ['brand', textLen(b.brand, limits.brand), `must be at most ${limits.brand.max} characters`],
    ['size', sizesAll.includes(String(b.size)), 'unknown size'],
    ['color', colors.some((c) => c.id === b.color), 'unknown color'],
    ['condition', CONDITIONS.includes(String(b.condition)), 'unknown condition'],
    ['notes', textLen(b.notes, limits.notes), `must be at most ${limits.notes.max} characters`],
    ['notes', b.condition !== 'has_flaws' || textLen(b.notes, { ...limits.notes, min: 1 }), 'required for has_flaws'],
    ['priceRetail', between(b.priceRetail, limits.priceRetail), `must be ${range(limits.priceRetail)}`],
    ['priceRent', between(b.priceRent, limits.priceRent), `must be ${range(limits.priceRent)}`],
    ['deposit', between(b.deposit, limits.deposit), `must be ${range(limits.deposit)}`],
    ['priceRent', Number(b.priceRent) < Number(b.priceRetail), 'must be less than priceRetail'],
    ['deposit', Number(b.deposit) <= Number(b.priceRetail), 'must not exceed priceRetail'],
    ['metro', textLen(b.metro, limits.metro), `must be ${range(limits.metro)} characters`],
    ...MEASURES.map((k): Check => {
      const v = b.measurements?.[k] ?? null
      return [
        `measurements.${k}`,
        v === null || between(v, limits.measurement),
        `must be ${range(limits.measurement)} or null`,
      ]
    }),
  ]
  const fields: Record<string, string> = {}
  for (const [field, ok, reason] of checks) if (!ok && !fields[field]) fields[field] = reason
  return fields
}

const unauthorized = () => apiError(401, 'unauthorized', 'not signed in')

export const listingHandlers = [
  http.post('/api/uploads', async ({ request, cookies }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const file = (await request.formData()).get('file')
    if (!(file instanceof Blob) || file.size === 0) {
      return apiError(400, 'validation', 'invalid upload', { file: 'required image' })
    }
    if (file.size > LISTING_RULES.uploadMaxMb * 1024 * 1024) return apiError(413, 'too_large', 'file too large')
    const id = addMockUpload(file)
    return HttpResponse.json<Upload>({ id, url: uploadUrl(id) }, { status: 201 })
  }),

  // Превью — только автору (с токеном); загрузку, уже приложенную к вещи, сервер не отдаёт — 404.
  http.get('/api/uploads/:id', ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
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

  http.get('/api/me/items', ({ request, cookies }) =>
    isSignedIn(request, cookies) ? HttpResponse.json<{ items: MyItem[] }>({ items: myItems() }) : unauthorized(),
  ),

  http.get('/api/me/items/:id/photo', ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const upload = myItemCover(readId(params.id) ?? 0)
    const blob = upload ? findUpload(upload) : undefined
    if (!blob) return apiError(404, 'not_found', 'photo not found')
    return new HttpResponse(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } })
  }),

  http.post('/api/me/items', async ({ request, cookies }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const body = normalize((await request.json()) as Partial<NewItem>)
    const fields = validate(body)
    if (Object.keys(fields).length) return apiError(400, 'validation', 'invalid item', fields)
    const { id, status } = addMyItem(body as NewItem)
    return HttpResponse.json<CreatedItem>({ id, status: status === 'active' ? 'active' : 'pending' }, { status: 201 })
  }),

  http.delete('/api/me/items/:id', ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const result = removeMyItem(readId(params.id) ?? 0)
    if (result === 'gone') return apiError(409, 'conflict', 'item is already removed')
    if (result === 'missing') return apiError(404, 'not_found', 'item not found')
    return new HttpResponse(null, { status: 204 })
  }),
]

// Для тестов: загрузки, гардероб и сброс состояния моков размещения.
export { addMockUpload, myItems, resetListingMocks } from './fixtures/listing'
