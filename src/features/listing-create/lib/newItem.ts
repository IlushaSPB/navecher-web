import type { ListingRules, NewItem } from '@/shared/api'
import type { ListingDraft, ListingFields, MeasureKey } from '../model/types'
import { recommendedIndex, RENT_MAX, RENT_MIN, suggestPrice, suggestRent } from './suggest'

const MEASURE_KEYS: MeasureKey[] = ['bust', 'waist', 'hips', 'length']

// FormField — поле формы; ключи — как в теле NewItem и в fields ошибки сервера («measurements.bust»).
export type FormField =
  | 'photos'
  | 'title'
  | 'brand'
  | 'size'
  | 'color'
  | 'condition'
  | 'notes'
  | `measurements.${MeasureKey}`
  | 'priceRetail'
  | 'priceRent'
  | 'deposit'
  | 'metro'

// FormErrors — тексты у полей; form — ошибка без поля (показываем над кнопкой).
export type FormErrors = Partial<Record<FormField | 'form', string>>

// Тексты у полей. Сервер пишет причины по-английски для разработчика — пользователю показываем свои.
const FIELD_TEXT: Record<FormField, string> = {
  photos: 'Фото устарели или их мало — вернитесь к первому шагу и добавьте снова',
  title: 'Название — от 2 до 80 символов',
  brand: 'Бренд — до 60 символов',
  size: 'Выберите размер',
  color: 'Выберите цвет',
  condition: 'Выберите состояние',
  notes: 'Опишите нюансы — до 1000 символов',
  'measurements.bust': 'От 30 до 250 см',
  'measurements.waist': 'От 30 до 250 см',
  'measurements.hips': 'От 30 до 250 см',
  'measurements.length': 'От 30 до 250 см',
  priceRetail: 'От 1 000 до 2 000 000 ₽',
  priceRent: 'Аренда — от 500 до 100 000 ₽',
  deposit: 'Залог — до 2 000 000 ₽',
  metro: 'Укажите метро — от 2 до 60 символов',
}

const isFormField = (key: string): key is FormField => key in FIELD_TEXT

// fieldErrorCount — сколько полей с ошибкой (без общей ошибки формы и фото): для «Проверьте поля: N».
export const fieldErrorCount = (errors: FormErrors) =>
  Object.entries(errors).filter(([k, v]) => v && k !== 'form' && k !== 'photos').length

// errorsFromApi — fields ответа 400 validation → тексты у полей формы; неизвестные ключи — общей ошибкой.
export function errorsFromApi(fields: Readonly<Record<string, string>>): FormErrors {
  const errors: FormErrors = {}
  for (const key of Object.keys(fields)) {
    if (isFormField(key)) errors[key] = FIELD_TEXT[key]
    else errors.form = 'Проверьте поля формы'
  }
  return errors
}

// parseAmount — число из поля ввода: «30 000 ₽» → 30000; пусто или не число — null.
export function parseAmount(text: string): number | null {
  const digits = text.replace(/[\s ₽]/g, '')
  return /^\d{1,9}$/.test(digits) ? Number(digits) : null
}

// pickPercent — выбранная подсказка, если она ещё есть в правилах; иначе советуемая.
const pickPercent = (chosen: number | null, percents: readonly number[]) =>
  chosen !== null && percents.includes(chosen) ? chosen : (percents[recommendedIndex(percents)] ?? null)

export const rentPercentOf = (f: ListingFields, rules: ListingRules) =>
  f.rentOwn.trim() ? null : pickPercent(f.rentPercent, rules.rentPercents)

export const depositPercentOf = (f: ListingFields, rules: ListingRules) =>
  pickPercent(f.depositPercent, rules.depositPercents)

type Suggest = (retail: number, percent: number) => number

// Суммы подсказок считаются от цены в магазине; пока её нет — null.
const fromRetail = (f: ListingFields, percent: number | null, suggest: Suggest) => {
  const retail = parseAmount(f.priceRetail)
  return retail === null || percent === null ? null : suggest(retail, percent)
}

export const rentOf = (f: ListingFields, rules: ListingRules) =>
  f.rentOwn.trim() ? parseAmount(f.rentOwn) : fromRetail(f, rentPercentOf(f, rules), suggestRent)

export const depositOf = (f: ListingFields, rules: ListingRules) =>
  fromRetail(f, depositPercentOf(f, rules), suggestPrice)

const inRange = (n: number | null, min: number, max: number) => n !== null && n >= min && n <= max
// длина — в символах Unicode, как считает сервер (эмодзи — один символ)
const chars = (s: string) => [...s.trim()].length
const lengthIn = (s: string, min: number, max: number) => inRange(chars(s), min, max)
// сервер убирает «м.» перед названием станции — проверяем то, что останется
const metroName = (s: string) => s.trim().replace(/^м\.\s*/i, '')
const measure = (text: string) => (text.trim() ? parseAmount(text) : null)

// validateDraft — те же правила, что у сервера: ошибки видны до отправки.
export function validateDraft({ photos, fields: f }: ListingDraft, rules: ListingRules): FormErrors {
  const done = photos.filter((p) => p.status === 'done').length
  const checks: [FormField, boolean][] = [
    ['photos', inRange(done, rules.photosMin, rules.photosMax)],
    ['title', lengthIn(f.title, 2, 80)],
    ['brand', chars(f.brand) <= 60],
    ['size', f.size !== null],
    ['color', f.color !== null],
    ['condition', f.condition !== null],
    ['notes', f.condition === 'has_flaws' ? lengthIn(f.notes, 1, 1000) : chars(f.notes) <= 1000],
    ...MEASURE_KEYS.map((k): [FormField, boolean] => {
      const text = f.measurements[k]
      return [`measurements.${k}`, !text.trim() || inRange(measure(text), 30, 250)]
    }),
    ['priceRetail', inRange(parseAmount(f.priceRetail), 1000, 2_000_000)],
    ['priceRent', inRange(rentOf(f, rules), RENT_MIN, RENT_MAX)],
    ['deposit', inRange(depositOf(f, rules), 0, 2_000_000)],
    ['metro', lengthIn(metroName(f.metro), 2, 60)],
  ]
  const errors: FormErrors = {}
  for (const [field, ok] of checks) if (!ok) errors[field] = FIELD_TEXT[field]
  return errors
}

// buildNewItem — тело POST /api/me/items из черновика или ошибки полей.
export function buildNewItem(draft: ListingDraft, rules: ListingRules): { item: NewItem } | { errors: FormErrors } {
  const errors = validateDraft(draft, rules)
  if (Object.keys(errors).length) return { errors }
  const f = draft.fields
  const { size, color, condition, measurements: m } = f
  if (!size || !color || !condition) return { errors: { form: 'Проверьте поля формы' } }
  return {
    item: {
      photos: draft.photos.flatMap((p) => (p.status === 'done' && p.id ? [p.id] : [])),
      title: f.title.trim(),
      brand: f.brand.trim(),
      size,
      color,
      condition,
      notes: f.notes.trim(),
      measurements: {
        bust: measure(m.bust),
        waist: measure(m.waist),
        hips: measure(m.hips),
        length: measure(m.length),
      },
      priceRetail: parseAmount(f.priceRetail) ?? 0,
      priceRent: rentOf(f, rules) ?? 0,
      deposit: depositOf(f, rules) ?? 0,
      metro: f.metro.trim(),
    },
  }
}
