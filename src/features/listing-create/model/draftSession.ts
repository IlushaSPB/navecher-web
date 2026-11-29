import { useMe } from '@/entities/session'
import { uploadPhoto } from '../api/uploads'
import { compressImage } from '../lib/compressImage'
import { createDraftStore, draftKey, type DraftStore } from './draftStore'
import { createPhotoQueue, type PhotoQueue } from './photoQueue'

// DraftSession — черновик «Разместить» и очередь загрузки его фото: общие для шагов 1 и 2.
export type DraftSession = { store: DraftStore; queue: PhotoQueue }

// Сеансы живут на уровне модуля, а не в React-состоянии: загрузка фото продолжается, пока пользователь
// переходит между шагами (экраны размонтируются), и исходники фото не теряются. Ключ — id пользователя.
const sessions = new Map<number | null, DraftSession>()

// draftSessionFor — сеанс пользователя (null — без входа, только в тестах); создаётся при первом обращении.
export function draftSessionFor(userId: number | null): DraftSession {
  let session = sessions.get(userId)
  if (!session) {
    const store = createDraftStore(draftKey(userId))
    session = { store, queue: createPhotoQueue({ store, compress: compressImage, upload: uploadPhoto }) }
    sessions.set(userId, session)
  }
  return session
}

// resetDraftSession — начать заново: черновик из хранилища и исходники фото из памяти.
export function resetDraftSession({ store, queue }: DraftSession) {
  queue.reset()
  store.clear()
}

// clearListingDraft — выход из аккаунта: черновик этого пользователя стираем.
export const clearListingDraft = (userId: number) => resetDraftSession(draftSessionFor(userId))

// useDraftSession — сеанс текущего пользователя. Пользователя берём из кэша сессии (его кладёт AuthProvider).
export function useDraftSession(): DraftSession {
  const userId = useMe({ enabled: false }).data?.id ?? null
  return draftSessionFor(userId)
}
