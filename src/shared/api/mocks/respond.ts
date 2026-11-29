import { HttpResponse } from 'msw'
import type { ApiErrorCode } from '../errors'
import { MOCK_TOKEN } from './fixtures/user'
import { hasMockSessionCookie } from './session'

// apiError — ответ-ошибка в формате API: {"error", "code", "fields"}.
export const apiError = (status: number, code: ApiErrorCode, error: string, fields?: Record<string, string>) =>
  HttpResponse.json({ error, code, ...(fields && { fields }) }, { status })

// readId — числовой id из пути (/api/items/:id); null — в пути не число.
export function readId(raw: string | readonly string[] | undefined): number | null {
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 ? n : null
}

// isSignedIn — вошёл ли автор запроса: Bearer-токен мини-аппа или кука сессии сайта (cookies — из резолвера MSW).
export const isSignedIn = (request: Request, cookies: Record<string, string>) =>
  request.headers.get('Authorization') === `Bearer ${MOCK_TOKEN}` || hasMockSessionCookie(cookies)
