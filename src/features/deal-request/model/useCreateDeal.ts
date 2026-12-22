import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createDeal, dealKeys } from '@/entities/deal'
import { itemKeys } from '@/entities/item'
import type { Deal, NewDeal } from '@/shared/api'

// useCreateDeal — отправить запрос владелице; новая сделка сразу в кэше её страницы.
// Отказ (вечер заняли, пока выбирали) — перезапрашиваем календарь платья, чтобы занятый день стал виден.
export function useCreateDeal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createDeal,
    onSuccess: (deal: Deal) => {
      queryClient.setQueryData(dealKeys.detail(deal.id), deal)
      void queryClient.invalidateQueries({ queryKey: dealKeys.mine() })
    },
    onError: (_e, body: NewDeal) => void queryClient.invalidateQueries({ queryKey: itemKeys.detail(body.itemId) }),
  })
}
