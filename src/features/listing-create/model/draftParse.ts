import { SIZES } from '@/shared/lib/sizes'
import { EMPTY_FIELDS, type DraftPhoto, type ListingDraft, type ListingFields, type MeasureKey } from './types'

// Формат черновика в localStorage. Меняется форма полей — увеличить: старый черновик тогда просто не читается.
export const DRAFT_VERSION = 1

export const EMPTY_DRAFT: ListingDraft = { photos: [], fields: EMPTY_FIELDS }

const CONDITIONS: readonly string[] = ['new_tag', 'worn_few', 'has_flaws'] satisfies NonNullable<
  ListingFields['condition']
>[]

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)
const digitsStr = (v: unknown) => (typeof v === 'string' && /^\d{0,9}$/.test(v) ? v : '')
const percent = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null)
const oneOf = <T extends string>(v: unknown, allowed: readonly string[]) =>
  typeof v === 'string' && allowed.includes(v) ? (v as T) : null

const isSavedPhoto = (p: unknown): p is DraftPhoto =>
  isRecord(p) && typeof p.key === 'string' && typeof p.id === 'string' && typeof p.url === 'string'

function parseMeasurements(v: unknown): ListingFields['measurements'] {
  const m = isRecord(v) ? v : {}
  const keys = Object.keys(EMPTY_FIELDS.measurements) as MeasureKey[]
  return Object.fromEntries(keys.map((k) => [k, digitsStr(m[k]).slice(0, 3)])) as ListingFields['measurements']
}

// parseFields — каждое поле проверяется по типу; чужое значение — пустое, а не падение формы.
function parseFields(v: unknown): ListingFields {
  const f = isRecord(v) ? v : {}
  return {
    title: str(f.title),
    brand: str(f.brand),
    size: oneOf<NonNullable<ListingFields['size']>>(f.size, SIZES),
    color: typeof f.color === 'string' && f.color ? (f.color as ListingFields['color']) : null, // есть ли такой цвет — решает форма по /api/config
    condition: oneOf<NonNullable<ListingFields['condition']>>(f.condition, CONDITIONS),
    notes: str(f.notes),
    measurements: parseMeasurements(f.measurements),
    priceRetail: digitsStr(f.priceRetail),
    metro: str(f.metro),
    rentPercent: percent(f.rentPercent),
    rentOwn: digitsStr(f.rentOwn),
    depositPercent: percent(f.depositPercent),
  }
}

// parseDraft — черновик из хранилища; битый, чужого формата или другой версии — пустой.
export function parseDraft(raw: string | null): ListingDraft {
  try {
    const data: unknown = JSON.parse(raw ?? 'null')
    if (!isRecord(data) || data.v !== DRAFT_VERSION) return EMPTY_DRAFT
    const photos = Array.isArray(data.photos) ? data.photos.filter(isSavedPhoto) : []
    return {
      photos: photos.map(({ key, id, url }) => ({ key, id, url, status: 'done' })),
      fields: parseFields(data.fields),
    }
  } catch {
    return EMPTY_DRAFT
  }
}

// serializeDraft — в хранилище только загруженные фото: незагруженные после перезагрузки не продолжить.
export const serializeDraft = ({ photos, fields }: ListingDraft) =>
  JSON.stringify({
    v: DRAFT_VERSION,
    photos: photos.filter((p) => p.status === 'done').map(({ key, id, url }) => ({ key, id, url })),
    fields,
  })
