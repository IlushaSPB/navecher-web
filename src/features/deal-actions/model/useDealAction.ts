import { useMutation, useQueryClient } from '@tanstack/react-query'
import { actDeal, dealKeys } from '@/entities/deal'
import { itemKeys } from '@/entities/item'
import type { Deal, DealAction } from '@/shared/api'

// useDealAction — шаг сделки. Успех — сделка из ответа сразу на экране; любой исход — перезапрос:
// при 409 вторая сторона успела раньше, и экран должен показать, что сейчас. Шаг меняет занятость платья —
// перезапрашиваем его карточку и календарь (лента от шага не меняется).
export function useDealAction(deal: Pick<Deal, 'id' | 'item'>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (action: DealAction) => actDeal(deal.id, action),
    onSuccess: (next: Deal) => queryClient.setQueryData(dealKeys.detail(deal.id), next),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: dealKeys.all })
      void queryClient.invalidateQueries({ queryKey: itemKeys.detail(deal.item.id) })
    },
  })
}
