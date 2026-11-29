import { useSyncExternalStore } from 'react'
import { useDraftSession } from './draftSession'

// useDraft — черновик целиком (фото и поля); меняется вместе на обоих шагах.
export function useDraft() {
  const { store } = useDraftSession()
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
