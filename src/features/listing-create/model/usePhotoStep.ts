import { useDraftSession } from './draftSession'
import { EMPTY_FIELDS } from './types'
import { useDraft } from './useDraft'
import { useListingRules } from './useListingRules'

// usePhotoStep — готовность шага 1: загружено не меньше photosMin и ничего не грузится.
export function usePhotoStep() {
  const { photos, fields } = useDraft()
  const { store } = useDraftSession()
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
