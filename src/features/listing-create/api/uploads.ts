import { request, type Upload } from '@/shared/api'

// Загрузки фото для будущей вещи. Живут на сервере сутки, превью видит только автор.

export function uploadPhoto(file: Blob) {
  const body = new FormData()
  body.append('file', file, 'photo.jpg')
  return request<Upload>('/api/uploads', { method: 'POST', body })
}

// uploadPreviewPath — превью загрузки (getUpload); качается с токеном через authImageQuery.
export const uploadPreviewPath = (id: string) => `/api/uploads/${id}`
