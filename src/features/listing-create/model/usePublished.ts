import { useSyncExternalStore } from 'react'
import { useDraftSession } from './draftSession'

// usePublished — итог публикации (id и статус); null — ещё не публиковали.
export function usePublished() {
  const { store } = useDraftSession()
  return useSyncExternalStore(store.subscribe, store.getPublished)
}
