import { readStorage, writeStorage } from '@/shared/lib/storage'

// Избранное — id платьев в localStorage, у каждого пользователя своё (как черновик «Разместить»):
// на одном устройстве может быть несколько аккаунтов. Без входа — общий ключ этого устройства.
// Общий стор на пользователя: сердечки в ленте и на платье меняются вместе,
// изменения из другой вкладки приходят через событие storage.
export const FAVORITES_KEY = 'nv_favorites'

export const favoritesKey = (userId: number | null) => (userId === null ? FAVORITES_KEY : `${FAVORITES_KEY}:${userId}`)

type Listener = () => void

function load(key: string): ReadonlySet<number> {
  try {
    const parsed: unknown = JSON.parse(readStorage(key) ?? '[]')
    return new Set(Array.isArray(parsed) ? parsed.filter(Number.isInteger) : [])
  } catch {
    return new Set()
  }
}

export type FavoritesStore = ReturnType<typeof createFavoritesStore>

export function createFavoritesStore(key: string) {
  let ids = load(key)
  const listeners = new Set<Listener>()
  const emit = () => listeners.forEach((l) => l())
  const save = (next: ReadonlySet<number>) => {
    ids = next
    writeStorage(key, next.size ? JSON.stringify([...next]) : null)
    emit()
  }

  function onStorage(e: StorageEvent) {
    if (e.key !== key) return
    ids = load(key)
    emit()
  }

  return {
    subscribe(listener: Listener) {
      if (!listeners.size) window.addEventListener('storage', onStorage)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (!listeners.size) window.removeEventListener('storage', onStorage)
      }
    },
    getSnapshot: (): ReadonlySet<number> => ids,
    toggle(id: number) {
      const next = new Set(ids)
      if (!next.delete(id)) next.add(id)
      save(next)
    },
    clear: () => save(new Set()),
    // merge — добавить id (например, отмеченные до входа)
    merge(more: ReadonlySet<number>) {
      if ([...more].every((id) => ids.has(id))) return
      save(new Set([...ids, ...more]))
    },
  }
}

const stores = new Map<number | null, FavoritesStore>()

// favoritesFor — избранное пользователя (null — без входа); стор создаётся при первом обращении.
export function favoritesFor(userId: number | null): FavoritesStore {
  let store = stores.get(userId)
  if (!store) {
    store = createFavoritesStore(favoritesKey(userId))
    stores.set(userId, store)
  }
  return store
}

// adoptGuestFavorites — вошли: сердечки, отмеченные без входа, переходят в избранное аккаунта.
export function adoptGuestFavorites(userId: number) {
  const guest = favoritesFor(null)
  const ids = guest.getSnapshot()
  if (!ids.size) return
  favoritesFor(userId).merge(ids)
  guest.clear()
}

// clearFavorites — выход из аккаунта: избранное этого пользователя с устройства стираем.
export const clearFavorites = (userId: number) => favoritesFor(userId).clear()
