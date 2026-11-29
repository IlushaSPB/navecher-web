import { useMemo } from 'react'
import { useConfig } from '@/shared/config'
import { SIZES } from '@/shared/lib/sizes'

// Пока /api/config не пришёл — ползунок с запасными границами; шаг и верх задаёт сервер.
const FALLBACK_PRICE_STEP = 500
const FALLBACK_PRICE_BOUND = 10_000

// useCatalogOptions — из чего выбирать в фильтрах: размеры, цвета, границы цены (из /api/config).
export function useCatalogOptions() {
  const { config } = useConfig()
  return useMemo(() => {
    const step = config?.priceStep || FALLBACK_PRICE_STEP
    return {
      sizes: config?.sizesAll?.length ? config.sizesAll : [...SIZES],
      colors: config?.colors ?? [],
      // сервер присылает верх кратным шагу: иначе ползунок не дойдёт до края «без ограничения»
      price: { min: step, max: config?.priceMaxBound || FALLBACK_PRICE_BOUND, step },
    }
  }, [config])
}
