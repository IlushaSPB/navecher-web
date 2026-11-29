import { http, HttpResponse } from 'msw'
import type { Login } from '../types'
import { MOCK_TOKEN, MOCK_USER } from './fixtures/user'
import { apiError, isSignedIn } from './respond'
import { clearedSessionCookie, sessionCookie } from './session'

// Вход как у сервера: сессия — в HttpOnly-куке; мини-апп дополнительно получает токен для Bearer.
const withCookie = () => ({ headers: { 'Set-Cookie': sessionCookie() } })

export const authHandlers = [
  http.get('/api/me', ({ request, cookies }) =>
    isSignedIn(request, cookies) ? HttpResponse.json(MOCK_USER) : apiError(401, 'unauthorized', 'not signed in'),
  ),
  http.post('/api/auth/dev', () => HttpResponse.json<Login>({ token: MOCK_TOKEN, user: MOCK_USER }, withCookie())),
  http.post<never, { initData?: string }>('/api/auth/telegram/webapp', async ({ request }) => {
    const { initData } = await request.json()
    return initData
      ? HttpResponse.json<Login>({ token: MOCK_TOKEN, user: MOCK_USER }, withCookie())
      : apiError(401, 'unauthorized', 'bad initData')
  }),
  // вход через виджет — переход браузера: кука и редирект на next (подпись hash мок не проверяет)
  http.get('/api/auth/telegram', ({ request }) => {
    const url = new URL(request.url)
    if (!url.searchParams.get('hash')) return redirect('/login?error=auth')
    const next = url.searchParams.get('next') ?? '/'
    return redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/', sessionCookie())
  }),
  http.post('/api/auth/logout', () => logoutResponse()),
  http.post('/api/auth/logout-all', () => logoutResponse()),
]

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ Location: location })
  if (cookie) headers.set('Set-Cookie', cookie)
  return new HttpResponse(null, { status: 302, headers })
}

const logoutResponse = () => new HttpResponse(null, { status: 204, headers: { 'Set-Cookie': clearedSessionCookie() } })

// Для тестов: токен и пользователь «вошедшего».
export { MOCK_TOKEN, MOCK_USER } from './fixtures/user'
