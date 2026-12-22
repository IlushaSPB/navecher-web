import { MutationCache, QueryCache, QueryClient, type DefaultOptions } from '@tanstack/react-query'
import { isApiError } from './errors'

const STALE_MS = 30_000
const MAX_RETRIES = 1

// shouldRetry — 4xx не повторяем (ответ не изменится); сеть и 5xx — одна повторная попытка.
export const shouldRetry = (failureCount: number, error: unknown) =>
  !(isApiError(error) && error.status < 500) && failureCount < MAX_RETRIES

type QueryClientOptions = {
  queries?: DefaultOptions['queries']
  // сервер ответил 401 на любой запрос или мутацию: сессия кончилась (истекла, «выйти везде» с другого устройства)
  onUnauthorized?: (client: QueryClient) => void
}

// createQueryClient — кэш запросов. Фокус окна не перезапрашивает: в Mini App он «мигает» при каждом сворачивании.
export function createQueryClient({ queries = {}, onUnauthorized }: QueryClientOptions = {}) {
  const onError = (error: unknown) => {
    if (onUnauthorized && isApiError(error, 'unauthorized')) onUnauthorized(client)
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { staleTime: STALE_MS, retry: shouldRetry, refetchOnWindowFocus: false, ...queries },
    },
  })
  return client
}
