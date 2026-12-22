import { useMutation, useQueryClient } from '@tanstack/react-query'
import { itemKeys, removeMyItem } from '@/entities/item'
import { isApiError, isConflict, type MyItem } from '@/shared/api'

type Snapshot = { previous?: MyItem[] }

// hasBookings — сервер не снял вещь: её ждёт подтверждённая аренда (409 с этой причиной).
export const hasBookings = (e: unknown) => isConflict(e, 'hasBookings')

// useRemoveMyItem — «Снять»: строка пропадает сразу; при ошибке возвращается. 404/409 — уже снята, это не ошибка;
// 409 из-за будущей аренды — ошибка: вещь остаётся в гардеробе.
export function useRemoveMyItem() {
  const queryClient = useQueryClient()
  const key = itemKeys.mine()
  return useMutation<void, Error, number, Snapshot>({
    mutationFn: async (id) => {
      try {
        await removeMyItem(id)
      } catch (e) {
        if (hasBookings(e) || (!isApiError(e, 'not_found') && !isApiError(e, 'conflict'))) throw e
      }
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<MyItem[]>(key)
      queryClient.setQueryData<MyItem[]>(key, (items) => items?.filter((i) => i.id !== id))
      return { previous }
    },
    onError: (_e, _id, snapshot) => queryClient.setQueryData(key, snapshot?.previous),
    // лента тоже меняется: снятое платье пропадает из каталога
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  })
}
