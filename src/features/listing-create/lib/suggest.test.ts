import { describe, expect, it } from 'vitest'
import { recommendedIndex, suggestPrice, suggestRent } from './suggest'

const RENT = { min: 500, max: 100_000 }

describe('suggestPrice — как на сервере', () => {
  it('округляет до 100 ₽ по правилу (x + 50) / 100 * 100 с целочисленным делением', () => {
    expect(suggestPrice(30_000, 15)).toBe(4500)
    expect(suggestPrice(30_000, 50)).toBe(15_000)
    expect(suggestPrice(1050, 15)).toBe(200) // 157 + 50 = 207 → 200
    expect(suggestPrice(1_000, 15)).toBe(200) // 150 + 50 = 200 → 200
    expect(suggestPrice(1_299, 10)).toBe(100) // 129 + 50 = 179 → 100
    expect(suggestPrice(2_490, 10)).toBe(200) // 249 + 50 = 299 → 200
    expect(suggestPrice(2_500, 10)).toBe(300) // 250 + 50 = 300 → 300
  })

  it('не меньше 100 ₽', () => {
    expect(suggestPrice(0, 10)).toBe(100)
    expect(suggestPrice(400, 10)).toBe(100)
  })

  it('подсказка аренды — в пределах limits.priceRent, как требует сервер', () => {
    expect(suggestRent(3_000, 15, RENT)).toBe(RENT.min) // 450 → 500
    expect(suggestRent(30_000, 15, RENT)).toBe(4500)
    expect(suggestRent(2_000_000, 20, RENT)).toBe(RENT.max) // 400 000 → 100 000
  })

  it('советуем — среднюю подсказку', () => {
    expect(recommendedIndex([10, 15, 20])).toBe(1)
    expect(recommendedIndex([50, 70])).toBe(0)
  })
})
