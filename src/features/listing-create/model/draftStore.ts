import type { CreatedItem, Upload } from '@/shared/api'
import { readStorage, writeStorage } from '@/shared/lib/storage'
import { EMPTY_DRAFT, parseDraft, serializeDraft } from './draftParse'
import type { DraftPhoto, ListingDraft, ListingFields } from './types'

// Черновик «Разместить» — в localStorage: закрыли или перезагрузили — продолжаем с того же места.
// Сохраняются поля и загруженные фото (id + url); загрузки в процессе живут только в памяти вкладки.
export const DRAFT_KEY = 'nv_listing_draft'

// draftKey — свой черновик у каждого пользователя: после смены аккаунта чужие поля не видны.
export const draftKey = (userId: number | null) => (userId === null ? DRAFT_KEY : `${DRAFT_KEY}:${userId}`)

type Listener = () => void

export type DraftStore = ReturnType<typeof createDraftStore>

// createDraftStore — стор черновика для useSyncExternalStore; key — ключ в localStorage.
export function createDraftStore(key = DRAFT_KEY) {
  let draft = parseDraft(readStorage(key))
  let dropped = 0 // сколько фото выбросили как устаревшие — для подсказки на шаге 1
  let published: CreatedItem | null = null // итог публикации — в памяти, до нового черновика
  const listeners = new Set<Listener>()
  const notify = () => listeners.forEach((l) => l())

  // commit — новое состояние в память и хранилище; пустой черновик ключ из хранилища убирает
  const commit = (next: ListingDraft) => {
    draft = next
    writeStorage(key, next === EMPTY_DRAFT ? null : serializeDraft(next))
    notify()
  }
  const setPhotos = (fn: (photos: DraftPhoto[]) => DraftPhoto[]) => commit({ ...draft, photos: fn(draft.photos) })
  const patchPhoto = (photoKey: string, patch: Partial<DraftPhoto>) =>
    setPhotos((ps) => ps.map((p) => (p.key === photoKey ? { ...p, ...patch } : p)))
  const reset = (result: CreatedItem | null) => {
    dropped = 0
    published = result
    commit(EMPTY_DRAFT)
  }

  return {
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: (): ListingDraft => draft,
    getPublished: () => published,
    droppedCount: () => dropped,
    has: (photoKey: string) => draft.photos.some((p) => p.key === photoKey),
    setField<K extends keyof ListingFields>(field: K, value: ListingFields[K]) {
      commit({ ...draft, fields: { ...draft.fields, [field]: value } })
    },
    addPhoto: (photoKey: string) => setPhotos((ps) => [...ps, { key: photoKey, status: 'uploading' }]),
    startPhoto: (photoKey: string) => patchPhoto(photoKey, { status: 'uploading', error: undefined, fatal: undefined }),
    resolvePhoto: (photoKey: string, { id, url }: Upload) => patchPhoto(photoKey, { status: 'done', id, url }),
    // fatal — повтор не поможет (формат не подходит): у плитки будет только «Убрать»
    failPhoto: (photoKey: string, { error, fatal }: { error: string; fatal: boolean }) =>
      patchPhoto(photoKey, { status: 'error', error, fatal: fatal || undefined }),
    removePhoto: (photoKey: string) => setPhotos((ps) => ps.filter((p) => p.key !== photoKey)),
    // makeCover — фото становится первым (обложкой), остальные сохраняют порядок
    makeCover: (photoKey: string) =>
      setPhotos((ps) => [...ps.filter((p) => p.key === photoKey), ...ps.filter((p) => p.key !== photoKey)]),
    // dropExpired — сервер удалил загрузку (старше суток): фото из черновика убираем
    dropExpired(photoKey: string) {
      if (!draft.photos.some((p) => p.key === photoKey)) return
      dropped += 1
      setPhotos((ps) => ps.filter((p) => p.key !== photoKey))
    },
    // expireAll — сервер не принял фото при публикации (устарели или уже приложены): все фото заново, поля остаются
    expireAll() {
      dropped += draft.photos.length
      setPhotos(() => [])
    },
    // finish — опубликовано: черновик стираем, итог помним для экрана результата
    finish: (created: CreatedItem) => reset(created),
    // dismissPublished — итог показали, начинаем новый черновик
    dismissPublished() {
      if (!published) return
      published = null
      notify()
    },
    clear: () => reset(null),
  }
}
