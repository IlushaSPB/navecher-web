import { useCallback } from 'react'
import { useDraftSession } from './draftSession'
import type { ListingFields } from './types'

// useSetDraftField — сеттер поля шага 2 (черновик сохраняется сразу).
export function useSetDraftField() {
  const { store } = useDraftSession()
  return useCallback(
    <K extends keyof ListingFields>(field: K, value: ListingFields[K]) => store.setField(field, value),
    [store],
  )
}
