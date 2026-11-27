// Подсказки аренды и залога — проценты от цены в магазине, округлённые до 100 ₽ (не меньше 100).
// Округление — как на сервере (listing.percents): иначе сумма в ячейке разойдётся с тем, что посчитает бот.
export const suggestPrice = (base: number, percent: number) =>
  Math.max(100, Math.floor((Math.floor((base * percent) / 100) + 50) / 100) * 100)

// Пределы аренды за вечер — как у сервера (NewItem.priceRent).
export const RENT_MIN = 500
export const RENT_MAX = 100_000

// suggestRent — подсказка аренды в пределах RENT_MIN…RENT_MAX: у дешёвого платья 10% — меньше 500 ₽,
// у очень дорогого 20% — больше 100 000 ₽; советуемая ячейка всё равно должна проходить проверку.
export const suggestRent = (retail: number, percent: number) =>
  Math.min(RENT_MAX, Math.max(RENT_MIN, suggestPrice(retail, percent)))

// recommendedIndex — средняя подсказка — «советуем».
export const recommendedIndex = (percents: readonly number[]) => Math.floor((percents.length - 1) / 2)
