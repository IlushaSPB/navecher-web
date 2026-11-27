import type { ListingRules } from '@/shared/api'
import { useConfig } from '@/shared/config'

// Пока /api/config не пришёл — правила как у сервера по умолчанию, чтобы форма не пустовала.
export const DEFAULT_RULES: ListingRules = {
  photosMin: 3,
  photosMax: 6,
  uploadMaxMb: 10,
  rentPercents: [10, 15, 20],
  depositPercents: [30, 50, 70],
}

// useListingRules — правила формы «Разместить» из /api/config → listing.
export const useListingRules = (): ListingRules => useConfig().config?.listing ?? DEFAULT_RULES
