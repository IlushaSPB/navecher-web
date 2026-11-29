import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, isApiError, NetworkError } from './errors'
import { request } from './http'
import { server } from './mocks/node'
import { tokenStore } from './token'

// ошибка запроса как значение: так удобнее проверять поля
const failure = (path: string) =>
  request(path).then(
    () => null,
    (e: unknown) => e,
  )

describe('http-клиент: ошибки', () => {
  it('новое тело {error, code, fields} — всё переносится в ApiError', async () => {
    server.use(
      http.get('/api/probe', () =>
        HttpResponse.json(
          { error: 'invalid filters', code: 'validation', fields: { date: 'in_past', size: 7 } },
          { status: 400 },
        ),
      ),
    )
    const e = await failure('/api/probe')
    expect(e).toBeInstanceOf(ApiError)
    expect(e).toMatchObject({
      status: 400,
      code: 'validation',
      message: 'invalid filters',
      fields: { date: 'in_past' },
    })
    expect(isApiError(e, 'validation')).toBe(true)
    expect(isApiError(e, 400)).toBe(true)
    expect(isApiError(e, 'not_found')).toBe(false)
  })

  it('старое тело {error} — код берётся из статуса, fields пустые', async () => {
    server.use(http.get('/api/probe', () => HttpResponse.json({ error: 'item not found' }, { status: 404 })))
    expect(await failure('/api/probe')).toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'item not found',
      fields: {},
    })
  })

  it('неизвестный код и не-JSON — по статусу и «HTTP <статус>»', async () => {
    server.use(http.get('/api/probe', () => HttpResponse.json({ error: 'x', code: 'teapot' }, { status: 500 })))
    expect(await failure('/api/probe')).toMatchObject({ code: 'internal', message: 'x' })

    server.use(http.get('/api/probe', () => HttpResponse.text('<html>Bad Gateway</html>', { status: 502 })))
    expect(await failure('/api/probe')).toMatchObject({ status: 502, code: 'unavailable', message: 'HTTP 502' })
  })

  it('обрыв сети — NetworkError', async () => {
    server.use(http.get('/api/probe', () => HttpResponse.error()))
    expect(await failure('/api/probe')).toBeInstanceOf(NetworkError)
  })
})

describe('http-клиент: запрос', () => {
  afterEach(() => tokenStore.clear())

  it('отправляет Bearer-токен и не отправляет пустые параметры', async () => {
    let seen: { auth: string | null; search: string } | null = null
    server.use(
      http.get('/api/probe', ({ request: req }) => {
        seen = { auth: req.headers.get('Authorization'), search: new URL(req.url).search }
        return HttpResponse.json({ ok: true })
      }),
    )
    tokenStore.set('t-1')
    await expect(request('/api/probe', { query: { size: 'S', color: '', date: undefined } })).resolves.toEqual({
      ok: true,
    })
    expect(seen).toEqual({ auth: 'Bearer t-1', search: '?size=S' })
  })

  it('204 — пустой ответ без ошибки', async () => {
    server.use(http.post('/api/probe', () => new HttpResponse(null, { status: 204 })))
    await expect(request('/api/probe', { method: 'POST' })).resolves.toBeUndefined()
  })
})

describe('http-клиент: защита сессии', () => {
  afterEach(() => vi.restoreAllMocks())

  it('чужой адрес — ошибка до запроса: ни кука, ни Bearer не уходят на другой сайт', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    tokenStore.set('t-1')
    for (const path of ['https://evil.example/api/me', '//evil.example/x', '/\\evil.example/x']) {
      await expect(request(path)).rejects.toThrow(/cross-origin/)
    }
    expect(fetchSpy).not.toHaveBeenCalled()
    tokenStore.clear()
  })

  it('меняющие запросы — с Content-Type: application/json, даже без тела; GET — без него', async () => {
    const types: Record<string, string | null> = {}
    const record = ({ request: req }: { request: Request }) => {
      types[req.method] = req.headers.get('Content-Type')
      return new HttpResponse(null, { status: 204 })
    }
    server.use(http.get('/api/probe', record), http.delete('/api/probe', record), http.post('/api/probe', record))
    await request('/api/probe')
    await request('/api/probe', { method: 'DELETE' })
    await request('/api/probe', { method: 'POST', body: { a: 1 } })
    expect(types).toEqual({ GET: null, DELETE: 'application/json', POST: 'application/json' })
  })

  it('FormData — multipart с границей от fetch, не JSON', async () => {
    let type: string | null = null
    server.use(
      http.post('/api/uploads', ({ request: req }) => {
        type = req.headers.get('Content-Type')
        return HttpResponse.json({ id: 'u1', url: '/api/uploads/u1' })
      }),
    )
    const body = new FormData()
    body.append('file', new Blob(['x'], { type: 'image/jpeg' }), 'photo.jpg')
    await request('/api/uploads', { method: 'POST', body })
    expect(type).toMatch(/^multipart\/form-data; boundary=/)
  })
})
