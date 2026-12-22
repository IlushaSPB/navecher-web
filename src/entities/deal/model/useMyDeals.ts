import { useQuery } from '@tanstack/react-query'
import { fetchMyDeals } from '../api/api'
import { dealKeys } from '../api/keys'

// Пока нет realtime: список обновляем сам — новые запросы и ответы появятся без перезагрузки.
const REFRESH_MS = 60_000

// useMyDeals — мои сделки (арендую и сдаю), свежие сверху.
export const useMyDeals = () =>
  useQuery({ queryKey: dealKeys.mine(), queryFn: ({ signal }) => fetchMyDeals(signal), refetchInterval: REFRESH_MS })
