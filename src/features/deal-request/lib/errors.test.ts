import { describe, expect, it } from 'vitest'
import { ApiError, CONFLICT, NetworkError } from '@/shared/api'
import { requestErrorText } from './errors'

const conflict = (message: string) => new ApiError({ status: 409, code: 'conflict', message })

describe('requestErrorText — почему запрос на вечер не ушёл', () => {
  it.each([
    { name: 'вечер занят', e: conflict(CONFLICT.dayBooked), want: /уже занят/ },
    { name: 'повтор', e: conflict(CONFLICT.duplicateRequest), want: /уже отправили/ },
    {
      name: 'лимит в сутки',
      e: new ApiError({ status: 429, code: 'too_many_requests', message: 'x' }),
      want: /много запросов/,
    },
    {
      name: 'дата',
      e: new ApiError({ status: 400, code: 'validation', message: 'x', fields: { day: 'in the past' } }),
      want: /дату/,
    },
    { name: 'нет сети', e: new NetworkError(null), want: /Нет связи/ },
  ])('$name', ({ e, want }) => expect(requestErrorText(e)).toMatch(want))
})
