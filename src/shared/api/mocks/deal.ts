import { http, HttpResponse } from 'msw'
import { localToday } from '@/shared/lib/date'
import type { Deal, DealAction, NewDeal } from '../types'
import {
  act,
  addDeal,
  DEAL_LIMITS,
  DEAL_RULES,
  dayBooked,
  dealPhoto,
  dealsOf,
  findDeal,
  hasOpenRequest,
  isDemoItem,
  requestsToday,
  view,
} from './fixtures/deal'
import { MOCK_USER } from './fixtures/user'
import { apiError, isSignedIn, readId } from './respond'

const unauthorized = () => apiError(401, 'unauthorized', 'not signed in')
const notFound = () => apiError(404, 'not_found', 'deal not found')
const me = MOCK_USER.id
const ACTIONS: DealAction[] = ['confirm', 'decline', 'cancel', 'hand_over', 'return', 'complete']

// Сделки как у сервера: только для вошедших, чужая сделка — 404, шаги — только из actions.
export const dealHandlers = [
  http.post('/api/deals', async ({ request, cookies }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const body = (await request.json()) as NewDeal
    if (body.day < localToday()) return apiError(400, 'validation', 'day is in the past', { day: 'in the past' })
    if ([...(body.message ?? '')].length > DEAL_RULES.messageMax) {
      return apiError(400, 'validation', 'message is too long', { message: 'too long' })
    }
    const lastDay = new Date(Date.now() + DEAL_RULES.daysAhead * 86_400_000).toISOString().slice(0, 10)
    if (body.day > lastDay) return apiError(400, 'validation', 'day is too far ahead', { day: 'too far ahead' })
    if (isDemoItem(body.itemId)) return apiError(403, 'forbidden', 'demo items cannot be rented')
    if (dayBooked(body)) return apiError(409, 'conflict', 'day is already booked')
    if (hasOpenRequest(body, me)) return apiError(409, 'conflict', 'request for this day is already sent')
    if (requestsToday(me) >= DEAL_LIMITS.perDay) return apiError(429, 'too_many_requests', 'too many requests today')
    const deal = addDeal(body, me)
    if (!deal) return apiError(404, 'not_found', 'item is not available')
    return HttpResponse.json<Deal>(view(deal, me), { status: 201 })
  }),

  http.get('/api/me/deals', ({ request, cookies }) =>
    isSignedIn(request, cookies)
      ? HttpResponse.json<{ deals: Deal[] }>({ deals: dealsOf(me).map((d) => view(d, me)) })
      : unauthorized(),
  ),

  http.get('/api/deals/:id', ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const deal = findDeal(readId(params.id) ?? 0, me)
    return deal ? HttpResponse.json<Deal>(view(deal, me)) : notFound()
  }),

  http.post('/api/deals/:id/actions', async ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const deal = findDeal(readId(params.id) ?? 0, me)
    if (!deal) return notFound()
    const { action } = (await request.json()) as { action: DealAction }
    if (!ACTIONS.includes(action)) return apiError(400, 'bad_request', 'unknown action')
    if (!act(deal, me, action)) return apiError(409, 'conflict', 'action is not allowed now')
    return HttpResponse.json<Deal>(view(deal, me))
  }),

  http.get('/api/deals/:id/photo', ({ request, cookies, params }) => {
    if (!isSignedIn(request, cookies)) return unauthorized()
    const deal = findDeal(readId(params.id) ?? 0, me)
    const blob = deal && dealPhoto(deal)
    return blob ? new HttpResponse(blob, { headers: { 'Content-Type': blob.type } }) : notFound()
  }),
]

// Для тестов: сброс и готовые сделки.
export { addDeal, resetDealMocks } from './fixtures/deal'
