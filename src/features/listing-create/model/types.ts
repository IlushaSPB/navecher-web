import type { ColorOption, ItemSize, NewItem } from '@/shared/api'

export type PhotoStatus = 'uploading' | 'error' | 'done'

// DraftPhoto — фото в черновике. key — свой ключ плитки; id и url — от сервера, когда загрузилось.
export type DraftPhoto = {
  key: string
  status: PhotoStatus
  id?: string
  url?: string
  error?: string // почему не загрузилось — по-русски, для плитки
  fatal?: boolean // повтор не поможет (формат не подходит) — только «Убрать»
}

export type MeasureKey = keyof NewItem['measurements']

// ListingFields — поля шага 2 как их видит форма: числа — строками из полей ввода.
export type ListingFields = {
  title: string
  brand: string
  size: ItemSize | null
  color: ColorOption['id'] | null
  condition: NewItem['condition'] | null
  notes: string
  measurements: Record<MeasureKey, string>
  priceRetail: string
  metro: string
  rentPercent: number | null // подсказка аренды; null — советуемая
  rentOwn: string // своя цена; непустая — главнее подсказки
  depositPercent: number | null // подсказка залога; null — советуемая
}

export type ListingDraft = { photos: DraftPhoto[]; fields: ListingFields }

export const EMPTY_FIELDS: ListingFields = {
  title: '',
  brand: '',
  size: null,
  color: null,
  condition: null,
  notes: '',
  measurements: { bust: '', waist: '', hips: '', length: '' },
  priceRetail: '',
  metro: '',
  rentPercent: null,
  rentOwn: '',
  depositPercent: null,
}
