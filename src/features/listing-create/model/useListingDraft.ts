import { useCallback, useSyncExternalStore } from 'react'
import { useListing, resetListing } from './listing'
import { EMPTY_FIELDS, type ListingFields } from './types'
import { useListingRules } from './useListingRules'

// useListingDraft — черновик целиком; меняется вместе на обоих шагах.
export function useListingDraft() {
  const { store } = useListing()
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}

// usePublished — итог публикации (id и статус); null — ещё не публиковали.
export function usePublished() {
  const { store } = useListing()
  return useSyncExternalStore(store.subscribe, store.getPublished)
}

// usePhotoStep — готовность шага 1: загружено не меньше photosMin и ничего не грузится.
export function usePhotoStep() {
  const { photos, fields } = useListingDraft()
  const { store } = useListing()
  const rules = useListingRules()
  const done = photos.filter((p) => p.status === 'done').length
  const uploading = photos.some((p) => p.status === 'uploading')
  const touched = photos.length > 0 || JSON.stringify(fields) !== JSON.stringify(EMPTY_FIELDS)
  return {
    photos,
    rules,
    done,
    missing: Math.max(0, rules.photosMin - done),
    room: Math.max(0, rules.photosMax - photos.length),
    canProceed: done >= rules.photosMin && !uploading,
    dropped: store.droppedCount(),
    touched, // есть что стирать — показываем «Начать заново»
  }
}

// useSetDraftField — сеттер поля шага 2 (черновик сохраняется сразу).
export function useSetDraftField() {
  const { store } = useListing()
  return useCallback(
    <K extends keyof ListingFields>(field: K, value: ListingFields[K]) => store.setField(field, value),
    [store],
  )
}

// useResetListing — «Начать заново»: стереть черновик и исходники фото.
export function useResetListing() {
  const listing = useListing()
  return useCallback(() => resetListing(listing), [listing])
}

// useDismissPublished — шаг 1 открыт заново: итог прошлой публикации больше не показываем.
export function useDismissPublished() {
  const { store } = useListing()
  return store.dismissPublished
}
