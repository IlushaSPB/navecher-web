import { NetworkError } from './errors'
import { toApiError } from './parseError'
import { tokenStore } from './token'

type Query = Record<string, string | number | undefined>

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown // объект уходит JSON; FormData — как multipart (загрузка файлов)
  query?: Query
  signal?: AbortSignal
  as?: 'json' | 'blob' // blob — ответ-картинка (превью загрузки), ошибки всё равно читаются как JSON
}

type HttpDeps = { getToken: () => string | null }

// Адрес запроса — абсолютный от текущей страницы (так его понимает и fetch в тестах).
// Только свой сайт: кука и Bearer-токен не должны уйти на чужой адрес, даже если он пришёл в данных.
// Пустые значения в query не отправляем: category= и size= сервер понимает как «все».
function buildUrl(path: string, query?: Query) {
  const url = new URL(path, window.location.href)
  if (url.origin !== window.location.origin) throw new Error(`cross-origin request blocked: ${url.origin}`)
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== '') url.searchParams.set(k, String(v))
  return url.href
}

async function readBody(res: Response, as: RequestOptions['as']): Promise<unknown> {
  if (res.ok && as === 'blob') return res.blob()
  if (res.status === 204) return undefined
  const text = await res.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

// createHttpClient — JSON поверх fetch: кука сессии (сайт), Bearer-токен (Mini App), типизированные ошибки.
export function createHttpClient({ getToken }: HttpDeps) {
  return async function request<T>(
    path: string,
    { method = 'GET', body, query, signal, as = 'json' }: RequestOptions = {},
  ): Promise<T> {
    const form = body instanceof FormData
    const headers: Record<string, string> = { Accept: as === 'blob' ? '*/*' : 'application/json' }
    // Сервер (защита от CSRF) принимает меняющие запросы только с JSON — даже DELETE и POST без тела.
    // У multipart заголовок с границей частей ставит сам fetch.
    if ((method !== 'GET' || body !== undefined) && !form) headers['Content-Type'] = 'application/json'
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`

    const url = buildUrl(path, query) // чужой адрес — ошибка сразу, не NetworkError
    const payload = form || body === undefined ? body : JSON.stringify(body)
    let res: Response
    try {
      res = await fetch(url, {
        method,
        headers,
        body: payload,
        credentials: 'include',
        signal,
      })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e
      throw new NetworkError(e)
    }

    const data = await readBody(res, as)
    if (!res.ok) throw toApiError(res.status, data)
    return data as T
  }
}

export const request = createHttpClient({ getToken: tokenStore.get })
