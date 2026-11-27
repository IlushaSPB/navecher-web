import type { ItemsQuery } from '@/shared/api'
import type { IsoMonth } from '@/shared/lib/date'

// itemKeys — ключи кэша платьев: от общего к частному, чтобы сбрасывать разом (invalidate itemKeys.all).
export const itemKeys = {
  all: ['items'] as const,
  lists: () => [...itemKeys.all, 'list'] as const,
  list: (query: ItemsQuery) => [...itemKeys.lists(), query] as const,
  total: (query: ItemsQuery) => [...itemKeys.all, 'total', query] as const,
  mine: () => [...itemKeys.all, 'mine'] as const, // «Мой гардероб»: сбрасывается вместе с лентой
  detail: (id: number) => [...itemKeys.all, 'detail', id] as const,
  availability: (id: number, month: IsoMonth | null) => [...itemKeys.detail(id), 'availability', month] as const,
}
