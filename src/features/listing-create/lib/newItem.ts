import type { ListingLimits, ListingRules, NewItem, Range } from '@/shared/api'
import { rub } from '@/shared/lib/format'
import type { ListingDraft, ListingFields, MeasureKey } from '../model/types'
import { recommendedIndex, suggestPrice, suggestRent } from './suggest'

const MEASURE_KEYS = ['bust', 'waist', 'hips', 'length'] as const satisfies readonly MeasureKey[]

// FORM_FIELDS — поля формы; ключи — как в теле NewItem и в fields ошибки сервера («measurements.bust»).
const FORM_FIELDS = [
  'photos',
  'title',
  'brand',
  'size',
  'color',
  'condition',
  'notes',
  ...MEASURE_KEYS.map((k) => `measurements.${k}` as const),
  'priceRetail',
  'priceRent',
  'deposit',
  'metro',
] as const

export type FormField = (typeof FORM_FIELDS)[number]

// FormErrors — тексты у полей; form — ошибка без поля (показываем над кнопкой).
export type FormErrors = Partial<Record<FormField | 'form', string>>

// fieldTexts — тексты у полей по пределам из /api/config. Сервер пишет причины по-английски для разработчика —
// пользователю показываем свои.
const fieldTexts = ({ title, brand, notes, metro, measurement: m, priceRetail, priceRent, deposit }: ListingLimits) => {
  const cm = `От ${m.min} до ${m.max} см`
  return {
    photos: 'Фото устарели или их мало — вернитесь к первому шагу и добавьте снова',
    title: `Название — от ${title.min} до ${title.max} символов`,
    brand: `Бренд — до ${brand.max} символов`,
    size: 'Выберите размер',
    color: 'Выберите цвет',
    condition: 'Выберите состояние',
    notes: `Опишите нюансы — до ${notes.max} символов`,
    'measurements.bust': cm,
    'measurements.waist': cm,
    'measurements.hips': cm,
    'measurements.length': cm,
    priceRetail: `От ${rub(priceRetail.min)} до ${rub(priceRetail.max)}`,
    priceRent: `Аренда — от ${rub(priceRent.min)} до ${rub(priceRent.max)}`,
    deposit: `Залог — до ${rub(deposit.max)}`,
    metro: `Укажите метро — от ${metro.min} до ${metro.max} символов`,
  } satisfies Record<FormField, string>
}

// цена в магазине — потолок: аренда строго дешевле платья, залог — не дороже (listing.CheckPrices на сервере)
const ABOVE_RETAIL = {
  priceRent: 'Аренда должна быть меньше цены в магазине',
  deposit: 'Залог — не больше цены в магазине',
} as const
// сервер на это правило отвечает причиной со ссылкой на priceRetail
const isAboveRetail = (reason: string) => reason.includes('priceRetail')

const isFormField = (key: string): key is FormField => (FORM_FIELDS as readonly string[]).includes(key)

// fieldErrorCount — сколько полей с ошибкой (без общей ошибки формы и фото): для «Проверьте поля: N».
export const fieldErrorCount = (errors: FormErrors) =>
  Object.entries(errors).filter(([k, v]) => v && k !== 'form' && k !== 'photos').length

// errorsFromApi — fields ответа 400 validation → тексты у полей формы; неизвестные ключи — общей ошибкой.
export function errorsFromApi(fields: Readonly<Record<string, string>>, limits: ListingLimits): FormErrors {
  const texts = fieldTexts(limits)
  const errors: FormErrors = {}
  for (const [key, reason] of Object.entries(fields)) {
    if ((key === 'priceRent' || key === 'deposit') && isAboveRetail(reason)) errors[key] = ABOVE_RETAIL[key]
    else if (isFormField(key)) errors[key] = texts[key]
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
  f.rentOwn.trim()
    ? parseAmount(f.rentOwn)
    : fromRetail(f, rentPercentOf(f, rules), (retail, p) => suggestRent(retail, p, rules.limits.priceRent))

export const depositOf = (f: ListingFields, rules: ListingRules) =>
  fromRetail(f, depositPercentOf(f, rules), suggestPrice)

const inRange = (n: number | null, { min, max }: Range) => n !== null && n >= min && n <= max
// длина — в символах Unicode, как считает сервер (эмодзи — один символ)
const chars = (s: string) => [...s.trim()].length
const lengthIn = (s: string, range: Range) => inRange(chars(s), range)
// сервер убирает «м.» перед названием станции — проверяем то, что останется
const metroName = (s: string) => s.trim().replace(/^м\.\s*/i, '')
const measure = (text: string) => (text.trim() ? parseAmount(text) : null)

// validateDraft — те же правила, что у сервера (пределы — из /api/config): ошибки видны до отправки.
export function validateDraft({ photos, fields: f }: ListingDraft, rules: ListingRules): FormErrors {
  const limits = rules.limits
  const done = photos.filter((p) => p.status === 'done').length
  // при «Есть нюансы» описание обязательно
  const notesRange = f.condition === 'has_flaws' ? { ...limits.notes, min: 1 } : limits.notes
  const checks: [FormField, boolean][] = [
    ['photos', inRange(done, { min: rules.photosMin, max: rules.photosMax })],
    ['title', lengthIn(f.title, limits.title)],
    ['brand', lengthIn(f.brand, limits.brand)],
    ['size', f.size !== null],
    ['color', f.color !== null],
    ['condition', f.condition !== null],
    ['notes', lengthIn(f.notes, notesRange)],
    ...MEASURE_KEYS.map((k): [FormField, boolean] => {
      const text = f.measurements[k]
      return [`measurements.${k}`, !text.trim() || inRange(measure(text), limits.measurement)]
    }),
    ['priceRetail', inRange(parseAmount(f.priceRetail), limits.priceRetail)],
    ['priceRent', inRange(rentOf(f, rules), limits.priceRent)],
    ['deposit', inRange(depositOf(f, rules), limits.deposit)],
    ['metro', lengthIn(metroName(f.metro), limits.metro)],
  ]
  const texts = fieldTexts(limits)
  const errors: FormErrors = {}
  for (const [field, ok] of checks) if (!ok) errors[field] = texts[field]
  return { ...aboveRetailErrors(f, rules), ...errors }
}

// aboveRetailErrors — аренда и залог в своих пределах, но дороже платья (своя цена 5 000 при цене в магазине 3 000).
function aboveRetailErrors(f: ListingFields, rules: ListingRules): FormErrors {
  const retail = parseAmount(f.priceRetail)
  if (retail === null) return {}
  const rent = rentOf(f, rules)
  const deposit = depositOf(f, rules)
  const errors: FormErrors = {}
  if (rent !== null && rent >= retail) errors.priceRent = ABOVE_RETAIL.priceRent
  if (deposit !== null && deposit > retail) errors.deposit = ABOVE_RETAIL.deposit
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
