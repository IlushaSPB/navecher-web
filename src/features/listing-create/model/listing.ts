import { useMe } from '@/entities/session'
import { uploadPhoto } from '../api/uploads'
import { compressImage } from '../lib/compressImage'
import { createDraftStore, draftKey, type DraftStore } from './draftStore'
import { createPhotoQueue, type PhotoQueue } from './photoQueue'

// Listing — черновик и очередь загрузки фото одного пользователя: общие для шагов 1 и 2.
export type Listing = { store: DraftStore; queue: PhotoQueue }

const listings = new Map<number | null, Listing>()

// listingFor — черновик пользователя (null — без входа, только в тестах); создаётся при первом обращении.
export function listingFor(userId: number | null): Listing {
  let listing = listings.get(userId)
  if (!listing) {
    const store = createDraftStore(draftKey(userId))
    listing = { store, queue: createPhotoQueue({ store, compress: compressImage, upload: uploadPhoto }) }
    listings.set(userId, listing)
  }
  return listing
}

// resetListing — начать заново: черновик из хранилища и исходники фото из памяти.
export function resetListing({ store, queue }: Listing) {
  queue.reset()
  store.clear()
}

// clearListingDraft — выход из аккаунта: черновик этого пользователя стираем.
export const clearListingDraft = (userId: number) => resetListing(listingFor(userId))

// useListing — черновик текущего пользователя. Пользователя берём из кэша сессии (его кладёт AuthProvider).
export function useListing(): Listing {
  const userId = useMe({ enabled: false }).data?.id ?? null
  return listingFor(userId)
}
