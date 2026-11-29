import { useQueries } from '@tanstack/react-query'
import { useEffect } from 'react'
import { isApiError } from '@/shared/api'
import { previewQuery } from '../api/uploads'
import { useDraftSession } from './draftSession'
import type { DraftPhoto } from './types'
import { useDraft } from './useDraft'

// useExpiredPhotoCheck — фото из восстановленного черновика, которых на сервере уже нет (старше суток), выбрасываем.
// Проверяем только фото без исходника в памяти: их загрузили в прошлом сеансе.
export function useExpiredPhotoCheck() {
  const { store, queue } = useDraftSession()
  const restored = (p: DraftPhoto): p is DraftPhoto & { id: string } =>
    p.status === 'done' && !!p.id && !queue.localFile(p.key)
  const photos = useDraft().photos.filter(restored)
  const results = useQueries({ queries: photos.map((p) => previewQuery(p.id)) })
  const expired = photos.filter((_, i) => isApiError(results[i]?.error, 'not_found')).map((p) => p.key)
  // массив каждый рендер новый — в зависимости эффекта отдаём строку, чтобы эффект не срабатывал зря
  const expiredKeys = expired.join(',')
  useEffect(() => {
    if (expiredKeys) expiredKeys.split(',').forEach(store.dropExpired)
  }, [expiredKeys, store])
}
