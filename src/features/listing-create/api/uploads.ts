import { authImageQuery, request, type Upload } from '@/shared/api'

// Загрузки фото для будущей вещи. Живут на сервере сутки, превью видит только автор.

export function uploadPhoto(file: Blob) {
  const body = new FormData()
  body.append('file', file, 'photo.jpg')
  return request<Upload>('/api/uploads', { method: 'POST', body })
}

// previewQuery — превью загрузки (getUpload): его видит только автор, поэтому через authImageQuery.
export const previewQuery = (id: string) => authImageQuery(`/api/uploads/${id}`)
