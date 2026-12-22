import { request, type Deal, type DealAction, type NewDeal } from '@/shared/api'

// Запросы сделок — обычные функции без React.

export const fetchMyDeals = async (signal?: AbortSignal): Promise<Deal[]> =>
  (await request<{ deals: Deal[] }>('/api/me/deals', { signal })).deals

export const fetchDeal = (id: number, signal?: AbortSignal) => request<Deal>(`/api/deals/${id}`, { signal })

// createDeal — запрос владелице на вечер.
export const createDeal = (body: NewDeal) => request<Deal>('/api/deals', { method: 'POST', body })

// actDeal — шаг сделки (только из Deal.actions); ответ — сделка после шага.
export const actDeal = (id: number, action: DealAction) =>
  request<Deal>(`/api/deals/${id}/actions`, { method: 'POST', body: { action } })
