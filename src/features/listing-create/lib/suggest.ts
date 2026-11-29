import type { Range } from '@/shared/api'

// Подсказки аренды и залога — проценты от цены в магазине, округлённые до 100 ₽ (не меньше 100).
// Округление — как на сервере (listing.percents): иначе сумма в ячейке разойдётся с тем, что посчитает бот.
export const suggestPrice = (base: number, percent: number) =>
  Math.max(100, Math.floor((Math.floor((base * percent) / 100) + 50) / 100) * 100)

// suggestRent — подсказка аренды в пределах rent (limits.priceRent): у дешёвого платья 10% — меньше минимума,
// у очень дорогого 20% — больше максимума; советуемая ячейка всё равно должна проходить проверку.
export const suggestRent = (retail: number, percent: number, rent: Range) =>
  Math.min(rent.max, Math.max(rent.min, suggestPrice(retail, percent)))

// recommendedIndex — средняя подсказка — «советуем».
export const recommendedIndex = (percents: readonly number[]) => Math.floor((percents.length - 1) / 2)
