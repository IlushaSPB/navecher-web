import { describe, expect, it } from 'vitest'
import { ApiError, CONFLICT, NetworkError } from '@/shared/api'
import { actionErrorText, actionView } from './actions'

const conflict = (message: string) => new ApiError({ status: 409, code: 'conflict', message })

describe('actionView — кнопки по роли и шагу', () => {
  it('отмена запроса арендатором — «Отозвать запрос», после подтверждения — «Отменить сделку»', () => {
    expect(actionView('cancel', 'renter', 'requested').label).toBe('Отозвать запрос')
    expect(actionView('cancel', 'renter', 'confirmed').label).toBe('Отменить сделку')
  })

  it.each(['decline', 'cancel', 'hand_over', 'return'] as const)('%s — только после подтверждения', (a) => {
    expect(actionView(a, 'owner', 'confirmed').confirm).toBeTruthy()
  })
})

describe('тексты ошибок — по причинам 409 из контракта', () => {
  it.each([
    { name: 'шаг: вечер занят', text: actionErrorText(conflict(CONFLICT.dayBooked)), want: /уже занят/ },
    {
      name: 'шаг: сделка изменилась',
      text: actionErrorText(conflict(CONFLICT.dealChanged)),
      want: /успела измениться/,
    },
    { name: 'шаг: нет сети', text: actionErrorText(new NetworkError(null)), want: /Нет связи/ },
  ])('$name', ({ text, want }) => expect(text).toMatch(want))
})
