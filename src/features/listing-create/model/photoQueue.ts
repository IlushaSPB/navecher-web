import { isApiError, NetworkError, type Upload } from '@/shared/api'
import { UnsupportedImageError } from '../lib/compressImage'
import type { DraftStore } from './draftStore'

type QueueDeps = {
  store: DraftStore
  compress: (file: Blob) => Promise<Blob>
  upload: (file: Blob) => Promise<Upload>
}

const MB = 1024 * 1024

// файл больше uploadMaxMb даже после сжатия — на сервер не шлём
class TooLargeError extends Error {}

export const UNSUPPORTED_TEXT = 'Этот формат не подходит — сохраните фото как JPEG'

// uploadErrorText — что написать на плитке, если фото не загрузилось.
export function uploadErrorText(e: unknown): string {
  if (e instanceof UnsupportedImageError) return UNSUPPORTED_TEXT
  if (e instanceof NetworkError) return 'Нет связи'
  if (e instanceof TooLargeError || isApiError(e, 'too_large')) return 'Слишком большое'
  if (isApiError(e, 'validation')) return 'Не похоже на фото'
  if (isApiError(e, 'unauthorized')) return 'Войдите снова'
  // сервер держит не больше 30 загрузок, не приложенных к платью; старые уходят через сутки
  if (isApiError(e, 'conflict')) return 'Много фото за сутки — попробуйте завтра'
  if (isApiError(e, 'too_many_requests')) return 'Слишком часто — подождите минуту'
  return 'Не загрузилось'
}

// isFatal — «Повторить» не поможет: файл не тот или лимит на сутки. Такое фото только убрать.
const isFatal = (e: unknown) =>
  e instanceof UnsupportedImageError ||
  e instanceof TooLargeError ||
  isApiError(e, 'too_large') ||
  isApiError(e, 'validation') ||
  isApiError(e, 'conflict')

let seq = 0
const newKey = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`

// createPhotoQueue — загрузка фото по одному: сжать → отправить → отметить в черновике.
// Исходники держим в памяти: для превью без запроса к серверу и для «Повторить».
export function createPhotoQueue({ store, compress, upload }: QueueDeps) {
  const files = new Map<string, Blob>()
  const authLost = new Set<() => void>()
  let chain: Promise<void> = Promise.resolve()

  async function uploadOne(key: string, maxBytes: number) {
    const file = files.get(key)
    if (!file || !store.has(key)) return // убрали, пока ждали очереди
    try {
      const blob = await compress(file)
      if (blob.size > maxBytes) throw new TooLargeError('file too large')
      const result = await upload(blob)
      if (store.has(key)) store.resolvePhoto(key, result)
    } catch (e) {
      const failure = { error: uploadErrorText(e), fatal: isFatal(e) }
      if (store.has(key)) store.failPhoto(key, failure)
      if (isApiError(e, 'unauthorized')) authLost.forEach((l) => l())
    }
  }

  const enqueue = (key: string, maxMb: number) => {
    chain = chain.then(() => uploadOne(key, maxMb * MB))
  }

  return {
    // add — новые фото в конец; сверх room (сколько ещё можно) — не берём
    add(picked: Blob[], room: number, maxMb: number) {
      for (const file of picked.slice(0, Math.max(0, room))) {
        const key = newKey()
        files.set(key, file)
        store.addPhoto(key)
        enqueue(key, maxMb)
      }
    },
    retry(key: string, maxMb: number) {
      if (!files.has(key)) return store.removePhoto(key)
      store.startPhoto(key)
      enqueue(key, maxMb)
    },
    remove(key: string) {
      files.delete(key)
      store.removePhoto(key)
    },
    // reset — забыть исходники (черновик опубликован или начат заново); загрузки в полёте черновик не тронут
    reset: () => files.clear(),
    localFile: (key: string) => files.get(key),
    // onAuthLost — сервер ответил 401: подписчик сбрасывает сессию; возвращает отписку
    onAuthLost(listener: () => void) {
      authLost.add(listener)
      return () => {
        authLost.delete(listener)
      }
    },
  }
}

export type PhotoQueue = ReturnType<typeof createPhotoQueue>
