import { useQuery } from '@tanstack/react-query'
import { sessionApi, sessionKeys } from '@/entities/session'

// Обновляем раньше, чем истечёт кука метки (10 минут): сервер вернёт ту же метку и продлит куку,
// так виджет на долго открытой странице входа не уведёт на ?error=auth. И в фоновой вкладке — по той же причине.
const REFRESH_MS = 5 * 60_000

// useLoginState — метка входа для data-auth-url виджета (защита от входа по подсунутой ссылке).
export function useLoginState() {
  return useQuery({
    queryKey: sessionKeys.loginState,
    queryFn: ({ signal }) => sessionApi.fetchLoginState(signal),
    select: (d) => d.state,
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: true,
  })
}
