import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useDropSession } from '@/entities/session'
import { cx } from '@/shared/lib/cx'
import { PlusIcon } from '@/shared/ui'
import { useDraftSession } from '../model/draftSession'
import { useExpiredPhotoCheck } from '../model/useExpiredPhotoCheck'
import { usePhotoStep } from '../model/usePhotoStep'
import { PhotoTile } from './PhotoTile'
import s from './PhotoGrid.module.css'

// Форматы, которые читает любой браузер: HEIC iOS сам переведёт в JPEG, раз его нет в списке.
const ACCEPT = 'image/jpeg,image/png,image/webp'

// PhotoGrid — шаг 1: обложка крупно, остальные плитками, «+ Фото», пока не набрали photosMax.
export function PhotoGrid() {
  const { photos, rules, room } = usePhotoStep()
  const { store, queue } = useDraftSession()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const dropSession = useDropSession()
  useExpiredPhotoCheck()

  // загрузка получила 401 — сессия кончилась: на вход, фото и поля останутся в черновике
  useEffect(() => queue.onAuthLost(dropSession), [queue, dropSession])

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    queue.add([...(e.target.files ?? [])], room, rules.uploadMaxMb)
    e.target.value = '' // то же фото можно выбрать снова
  }
  const close = (fn: () => void) => () => {
    setOpenKey(null)
    fn()
  }

  return (
    <div className={s.grid}>
      {photos.map((photo, i) => (
        <PhotoTile
          key={photo.key}
          photo={photo}
          index={i}
          open={openKey === photo.key}
          onToggle={() => setOpenKey(openKey === photo.key ? null : photo.key)}
          onCover={close(() => store.makeCover(photo.key))}
          onRemove={close(() => queue.remove(photo.key))}
          onRetry={() => queue.retry(photo.key, rules.uploadMaxMb)}
        />
      ))}
      {room > 0 && (
        <button
          type="button"
          className={cx(s.tile, s.add, photos.length === 0 && s.cover)}
          aria-label="Добавить фото"
          onClick={() => input.current?.click()}
        >
          <PlusIcon size={18} />
          <span>Фото</span>
        </button>
      )}
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={onPick} />
    </div>
  )
}
