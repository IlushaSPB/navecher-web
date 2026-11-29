import type { ListingRules } from '@/shared/api'
import { useConfig } from '@/shared/config'

// Пока /api/config не пришёл — правила как у сервера (internal/listing/rules.go), чтобы форма не пустовала.
// Это единственная копия чисел правил во фронте: дальше всё берётся из config.listing, а сервер проверит сам.
export const DEFAULT_RULES: ListingRules = {
  photosMin: 3,
  photosMax: 6,
  uploadMaxMb: 10,
  rentPercents: [10, 15, 20],
  depositPercents: [30, 50, 70],
  limits: {
    title: { min: 2, max: 80 },
    brand: { min: 0, max: 60 },
    notes: { min: 0, max: 1000 },
    metro: { min: 2, max: 60 },
    measurement: { min: 30, max: 250 },
    priceRetail: { min: 1000, max: 2_000_000 },
    priceRent: { min: 500, max: 100_000 },
    deposit: { min: 0, max: 2_000_000 },
  },
}

// useListingRules — правила формы «Разместить» из /api/config → listing.
export const useListingRules = (): ListingRules => useConfig().config?.listing ?? DEFAULT_RULES
