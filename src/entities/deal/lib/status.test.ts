import { describe, expect, it } from 'vitest'
import type { Deal } from '@/shared/api'
import { dealHint, isActiveDeal } from './status'

const deal = (over: Partial<Deal>): Deal => ({
  id: 1,
  status: 'requested',
  day: '2030-01-10',
  message: '',
  role: 'renter',
  item: { id: 1, title: 'Платье', photo: '', priceRent: 4000, deposit: 0, metro: '' },
  counterpart: { displayName: 'Мария', telegramUrl: null },
  actions: ['cancel'],
  cancelledBy: null,
  createdAt: '2030-01-01T10:00:00Z',
  updatedAt: '2030-01-01T10:00:00Z',
  ...over,
})

describe('isActiveDeal — что показывать в «Сейчас»', () => {
  it.each([
    { name: 'запрос с кнопками', d: deal({}), want: true },
    {
      name: 'запрос на прошедший вечер у владелицы — без кнопок',
      d: deal({ role: 'owner', actions: [] }),
      want: false,
    },
    { name: 'подтверждённая с шагами', d: deal({ status: 'confirmed', actions: ['cancel'] }), want: true },
    { name: 'подтверждённая давно, итог спрашивает бот', d: deal({ status: 'confirmed', actions: [] }), want: false },
    { name: 'платье у арендатора — ждём возврата', d: deal({ status: 'handed_over', actions: [] }), want: true },
    {
      name: 'вернули — ждём подтверждения залога',
      d: deal({ status: 'returned', role: 'owner', actions: [] }),
      want: true,
    },
    { name: 'завершена', d: deal({ status: 'completed', actions: [] }), want: false },
    { name: 'отменена', d: deal({ status: 'cancelled', actions: [] }), want: false },
  ])('$name', ({ d, want }) => expect(isActiveDeal(d)).toBe(want))
})

describe('dealHint — кто отменил', () => {
  it.each([
    { name: 'я', cancelledBy: 'me' as const, text: 'Вы отменили сделку.' },
    { name: 'вторая сторона', cancelledBy: 'counterpart' as const, text: 'Вторая сторона отменила сделку.' },
    { name: 'неизвестно (старые сделки)', cancelledBy: null, text: 'Сделка отменена.' },
  ])('$name', ({ cancelledBy, text }) => {
    expect(dealHint(deal({ status: 'cancelled', actions: [], cancelledBy }))).toBe(text)
  })
})
