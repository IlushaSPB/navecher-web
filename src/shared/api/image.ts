import { request } from './http'

// authImageQuery — картинка, которую сервер отдаёт только владельцу (превью загрузки, обложка вещи на проверке).
// Качаем с токеном в Authorization: в мини-аппе <img src> донёс бы только куку, а она там ненадёжна.
// Картинка по адресу не меняется — один раз за сеанс.
export const authImageQuery = (path: string) => ({
  queryKey: ['auth-image', path] as const,
  queryFn: ({ signal }: { signal: AbortSignal }) => request<Blob>(path, { signal, as: 'blob' }),
  staleTime: Infinity,
})
