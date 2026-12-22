import { useQuery } from '@tanstack/react-query'
import { fetchDeal } from '../api/api'
import { dealKeys } from '../api/keys'
import { isActiveDeal } from '../lib/status'

// Пока нет realtime: идущую сделку перезапрашиваем — шаг второй стороны появится без перезагрузки.
const ACTIVE_REFRESH_MS = 30_000

// useDeal — сделка по id (только своя; чужая — 404).
export const useDeal = (id: number) =>
  useQuery({
    queryKey: dealKeys.detail(id),
    queryFn: ({ signal }) => fetchDeal(id, signal),
    refetchInterval: (q) => (q.state.data && isActiveDeal(q.state.data) ? ACTIVE_REFRESH_MS : false),
  })
