import type { Deal, DealAction, DealRules, DealStatus, Item, NewDeal } from '../../types'
import { localToday } from '@/shared/lib/date'
import { ITEMS } from './items'
import { MOCK_USER } from './user'

// DEAL_RULES — правила запроса на вечер, как в /api/config → deal (internal/deal).
export const DEAL_RULES: DealRules = { messageMax: 500, daysAhead: 90 }
// DEAL_LIMITS — пределы сервера, которых нет в /api/config (internal/deal: MaxRequestsPerDay).
export const DEAL_LIMITS = { perDay: 10 } as const

// Мок-сделка: что видит сервер (обе стороны), а не одна из них.
type MockDeal = {
  id: number
  item: Item
  ownerId: number
  renterId: number
  renterName: string
  day: string
  message: string
  status: DealStatus
  cancelledBy: number | null
  createdAt: string
  updatedAt: string
}

// Чужая сторона в моках: владелица платьев каталога и арендатор входящего запроса.
const OWNER_ID = 77
const RENTER_ID = 78

// Шаги, как у сервера (internal/deal/rules.go: allowed и steps): кто что может на каждом шаге и куда это ведёт.
// Правила дат упрощены: передача — не раньше чем накануне вечера; остальное проверяют тесты через server.use.
type Role = 'owner' | 'renter'
const ALLOWED: Partial<Record<DealStatus, Record<Role, DealAction[]>>> = {
  requested: { owner: ['confirm', 'decline'], renter: ['cancel'] },
  confirmed: { owner: ['hand_over', 'cancel'], renter: ['cancel'] },
  handed_over: { owner: ['return'], renter: [] },
  returned: { owner: [], renter: ['complete'] },
}
const TO: Record<DealAction, DealStatus> = {
  confirm: 'confirmed',
  decline: 'declined',
  cancel: 'cancelled',
  hand_over: 'handed_over',
  return: 'returned',
  complete: 'completed',
}

let deals: MockDeal[] = []
let nextId = 1

// resetDealMocks — без сделок, кроме одного входящего запроса (чтобы в dev:mock было что подтвердить).
export function resetDealMocks() {
  deals = []
  nextId = 1
  const mine = ITEMS.find((i) => !i.demo) ?? ITEMS[0]
  if (mine) addDeal({ itemId: mine.id, day: inDays(3), message: 'Свадьба подруги, рост 170' }, RENTER_ID, MOCK_USER.id)
}

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

// addDeal — запрос renterId; ownerId — владелица (по умолчанию — чужая).
export function addDeal(body: NewDeal, renterId: number, ownerId = OWNER_ID): MockDeal | null {
  const item = ITEMS.find((i) => i.id === body.itemId)
  if (!item) return null
  const now = new Date().toISOString()
  const deal: MockDeal = {
    id: nextId++,
    item,
    ownerId,
    renterId,
    renterName: renterId === MOCK_USER.id ? MOCK_USER.firstName : 'Анна',
    day: body.day,
    message: body.message ?? '',
    status: 'requested',
    cancelledBy: null,
    createdAt: now,
    updatedAt: now,
  }
  deals = [deal, ...deals]
  return deal
}

export const findDeal = (id: number, userId: number) =>
  deals.find((d) => d.id === id && (d.ownerId === userId || d.renterId === userId))

export const dealsOf = (userId: number) => deals.filter((d) => d.ownerId === userId || d.renterId === userId)

// Вечер занимает и следующий день: соседние с подтверждённым вечера заняты (catalog.ConflictWindow).
const BOOKING: DealStatus[] = ['confirmed', 'handed_over', 'returned', 'completed']
const daysBetween = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000
export const dayBooked = (b: NewDeal) =>
  deals.some((d) => d.item.id === b.itemId && BOOKING.includes(d.status) && daysBetween(d.day, b.day) <= 1)

// requestsToday — сколько запросов userId отправил за сутки (квота сервера — DEAL_LIMITS.perDay).
export const requestsToday = (userId: number) =>
  deals.filter((d) => d.renterId === userId && Date.now() - Date.parse(d.createdAt) < 86_400_000).length

export const isDemoItem = (itemId: number) => ITEMS.find((i) => i.id === itemId)?.demo ?? false

export const hasOpenRequest = (b: NewDeal, userId: number) =>
  deals.some((d) => d.status === 'requested' && d.item.id === b.itemId && d.renterId === userId && d.day === b.day)

const dayBefore = (day: string) => new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10)

function actionsOf(d: MockDeal, userId: number): DealAction[] {
  const role: Role = d.ownerId === userId ? 'owner' : 'renter'
  const acts = ALLOWED[d.status]?.[role] ?? []
  return acts.filter((a) => a !== 'hand_over' || localToday() >= dayBefore(d.day))
}

// act — шаг сделки; false — сейчас нельзя (сервер отвечает 409).
export function act(d: MockDeal, userId: number, a: DealAction): boolean {
  if (!actionsOf(d, userId).includes(a)) return false
  d.status = TO[a]
  d.updatedAt = new Date().toISOString()
  if (a === 'cancel') d.cancelledBy = userId
  return true
}

// dealPhoto — фото платья сделки, как /api/deals/{id}/photo: у демо-платьев каталога моков — SVG в data:.
export function dealPhoto(d: MockDeal): Blob | null {
  const src = d.item.photos[0] ?? ''
  const svg = src.startsWith('data:image/svg+xml,') ? decodeURIComponent(src.slice('data:image/svg+xml,'.length)) : null
  return svg ? new Blob([svg], { type: 'image/svg+xml' }) : null
}

const CONTACT_OPEN: DealStatus[] = ['confirmed', 'handed_over', 'returned', 'completed', 'disputed']

const cancelledBy = (d: MockDeal, userId: number): Deal['cancelledBy'] => {
  if (d.cancelledBy === null) return null
  return d.cancelledBy === userId ? 'me' : 'counterpart'
}

// view — сделка глазами userId (как Deal в ответе сервера).
export function view(d: MockDeal, userId: number): Deal {
  const role = d.ownerId === userId ? 'owner' : 'renter'
  const open = CONTACT_OPEN.includes(d.status)
  return {
    id: d.id,
    status: d.status,
    day: d.day,
    message: d.message,
    role,
    item: {
      id: d.item.id,
      title: d.item.title,
      photo: d.item.photos[0] ? `/api/deals/${d.id}/photo` : '',
      priceRent: d.item.priceRent,
      deposit: d.item.deposit,
      metro: d.item.metro,
    },
    counterpart:
      role === 'owner'
        ? { displayName: d.renterName, telegramUrl: open ? 'https://t.me/anna_renter' : null }
        : { displayName: d.item.owner.displayName, telegramUrl: open ? 'https://t.me/owner_maria' : null },
    actions: actionsOf(d, userId),
    cancelledBy: cancelledBy(d, userId),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }
}

resetDealMocks()
