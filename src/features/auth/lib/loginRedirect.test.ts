import { describe, expect, it } from 'vitest'
import { safeNext, widgetAuthUrl } from './loginRedirect'

describe('safeNext — возврат после входа только на свой сайт', () => {
  it.each([
    [null, '/'],
    ['', '/'],
    ['/profile', '/profile'],
    ['/items/1?date=2026-12-12#top', '/items/1?date=2026-12-12#top'],
    ['/%09/evil.com', '/%09/evil.com'], // закодированный таб — просто часть своего пути
  ])('%j → %j', (raw, expected) => {
    expect(safeNext(raw)).toBe(expected)
  })

  it.each([
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com', // так приходит ?next=%2F%09%2Fevil.com после раскодирования
    '/\n/evil.com',
    'https://evil.com/x',
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
  ])('%j — чужой, ведём на главную', (raw) => {
    expect(safeNext(raw)).toBe('/')
  })
})

describe('widgetAuthUrl — адрес возврата виджета Telegram', () => {
  it('свой сервер, next закодирован и проверен', () => {
    expect(widgetAuthUrl('/items/1?date=2026-12-12')).toBe(
      `${window.location.origin}/api/auth/telegram?next=%2Fitems%2F1%3Fdate%3D2026-12-12`,
    )
    expect(widgetAuthUrl('//evil.com')).toBe(`${window.location.origin}/api/auth/telegram?next=%2F`)
  })
})
