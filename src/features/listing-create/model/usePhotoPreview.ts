import { useQueries, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { authImageQuery, isApiError } from '@/shared/api'
import { useObjectUrl } from '@/shared/lib/useObjectUrl'
import { uploadPreviewPath } from '../api/uploads'
import { useListing } from './listing'
import type { DraftPhoto } from './types'
import { useListingDraft } from './useListingDraft'

const previewQuery = (id: string) => authImageQuery(uploadPreviewPath(id))

// useDraftPhotoCheck — фото из восстановленного черновика, которых на сервере уже нет (старше суток), выбрасываем.
// Проверяем только фото без исходника в памяти: их загрузили в прошлом сеансе.
export function useDraftPhotoCheck() {
  const { store, queue } = useListing()
  const restored = (p: DraftPhoto): p is DraftPhoto & { id: string } =>
    p.status === 'done' && !!p.id && !queue.localFile(p.key)
  const photos = useListingDraft().photos.filter(restored)
  const results = useQueries({ queries: photos.map((p) => previewQuery(p.id)) })
  const expired = photos.filter((_, i) => isApiError(results[i]?.error, 'not_found')).map((p) => p.key)
  const expiredKey = expired.join(',')
  useEffect(() => {
    if (expiredKey) expiredKey.split(',').forEach(store.dropExpired)
  }, [expiredKey, store])
}

// usePhotoSrc — картинка плитки: свой файл из памяти, иначе превью с сервера (с токеном).
export function usePhotoSrc(photo: DraftPhoto) {
  const { queue } = useListing()
  const local = queue.localFile(photo.key)
  const id = !local && photo.id ? photo.id : ''
  const { data } = useQuery({ ...previewQuery(id), enabled: !!id })
  return useObjectUrl(local ?? data)
}
