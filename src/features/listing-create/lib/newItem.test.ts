import { describe, expect, it } from 'vitest'
import type { DraftPhoto, ListingDraft } from '../model/types'
import { EMPTY_FIELDS } from '../model/types'
import { DEFAULT_RULES as RULES } from '../model/useListingRules'
import { buildNewItem, errorsFromApi, parseAmount } from './newItem'

const photo = (n: number): DraftPhoto => ({ key: `k${n}`, id: `up${n}`, url: `/api/uploads/up${n}`, status: 'done' })

const filled: ListingDraft = {
  photos: [photo(1), photo(2), photo(3), { key: 'k4', status: 'error', error: 'Нет связи' }],
  fields: {
    ...EMPTY_FIELDS,
    title: '  Атласное платье с разрезом ',
    brand: 'Rasario',
    size: 'S',
    color: 'black',
    condition: 'worn_few',
    measurements: { bust: '86', waist: '', hips: '92', length: '' },
    priceRetail: '30000',
    metro: 'Кропоткинская',
  },
}

describe('buildNewItem', () => {
  it('собирает тело запроса: советуемые аренда и залог, загруженные фото по порядку, пустые замеры — null', () => {
    expect(buildNewItem(filled, RULES)).toEqual({
      item: {
        photos: ['up1', 'up2', 'up3'],
        title: 'Атласное платье с разрезом',
        brand: 'Rasario',
        size: 'S',
        color: 'black',
        condition: 'worn_few',
        notes: '',
        measurements: { bust: 86, waist: null, hips: 92, length: null },
        priceRetail: 30_000,
        priceRent: 4500,
        deposit: 15_000,
        metro: 'Кропоткинская',
      },
    })
  })

  it('своя цена аренды главнее подсказки; выбранные проценты — из правил', () => {
    const draft = { ...filled, fields: { ...filled.fields, rentOwn: '5000', depositPercent: 70 } }
    expect(buildNewItem(draft, RULES)).toMatchObject({ item: { priceRent: 5000, deposit: 21_000 } })
  })

  it('ошибки у полей: мало фото, нюансы без описания, замер вне диапазона, нет цвета', () => {
    const draft: ListingDraft = {
      photos: [photo(1)],
      fields: {
        ...filled.fields,
        color: null,
        condition: 'has_flaws',
        measurements: { ...filled.fields.measurements, waist: '12' },
      },
    }
    const result = buildNewItem(draft, RULES)
    expect('errors' in result && Object.keys(result.errors).sort()).toEqual([
      'color',
      'measurements.waist',
      'notes',
      'photos',
    ])
  })
})

describe('цена в магазине — потолок', () => {
  it('своя аренда не дешевле платья — своя ошибка, а не «от 500 до 100 000»', () => {
    const draft = { ...filled, fields: { ...filled.fields, priceRetail: '3000', rentOwn: '5000' } }
    expect(buildNewItem(draft, RULES)).toEqual({ errors: { priceRent: 'Аренда должна быть меньше цены в магазине' } })
  })

  it('ответ сервера про priceRetail — тот же текст у поля', () => {
    const errors = errorsFromApi(
      { priceRent: 'must be less than priceRetail', deposit: 'must not exceed priceRetail' },
      RULES.limits,
    )
    expect(errors).toEqual({
      priceRent: 'Аренда должна быть меньше цены в магазине',
      deposit: 'Залог — не больше цены в магазине',
    })
  })
})

describe('errorsFromApi', () => {
  it('ключи сервера → поля формы с русскими текстами; незнакомые — общей ошибкой', () => {
    const errors = errorsFromApi(
      {
        title: 'must be 2-80 characters',
        'measurements.bust': 'must be 30-250 or null',
        photos: 'unknown or used upload',
        category: 'unknown',
      },
      RULES.limits,
    )
    expect(errors).toEqual({
      title: 'Название — от 2 до 80 символов',
      'measurements.bust': 'От 30 до 250 см',
      photos: expect.stringContaining('Фото устарели') as string,
      form: 'Проверьте поля формы',
    })
  })
})

describe('parseAmount', () => {
  it('понимает пробелы и ₽, отвергает не числа', () => {
    expect(parseAmount('30 000 ₽')).toBe(30_000)
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('12a')).toBeNull()
  })
})
