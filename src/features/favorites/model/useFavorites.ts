import { useCallback, useSyncExternalStore } from 'react'
import { useMe } from '@/entities/session'
import { favoritesFor } from './favoritesStore'

// useFavoritesStore — избранное текущего пользователя. Пользователя берём из кэша сессии (его кладёт AuthProvider).
function useFavoritesStore() {
  const userId = useMe({ enabled: false }).data?.id ?? null
  return favoritesFor(userId)
}

// useFavorites — все сохранённые id (для будущего раздела «Избранное»).
export function useFavorites() {
  const store = useFavoritesStore()
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}

// useFavorite — сохранено ли платье и переключатель.
export function useFavorite(id: number): [saved: boolean, toggle: () => void] {
  const store = useFavoritesStore()
  const saved = useSyncExternalStore(store.subscribe, () => store.getSnapshot().has(id))
  const toggle = useCallback(() => store.toggle(id), [store, id])
  return [saved, toggle]
}
