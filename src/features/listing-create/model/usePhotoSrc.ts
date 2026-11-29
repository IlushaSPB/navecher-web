import { useQuery } from '@tanstack/react-query'
import { useObjectUrl } from '@/shared/lib/useObjectUrl'
import { previewQuery } from '../api/uploads'
import { useDraftSession } from './draftSession'
import type { DraftPhoto } from './types'

// usePhotoSrc — картинка плитки: свой файл из памяти, иначе превью с сервера (с токеном).
export function usePhotoSrc(photo: DraftPhoto) {
  const { queue } = useDraftSession()
  const local = queue.localFile(photo.key)
  const id = !local && photo.id ? photo.id : ''
  const { data } = useQuery({ ...previewQuery(id), enabled: !!id })
  return useObjectUrl(local ?? data)
}
