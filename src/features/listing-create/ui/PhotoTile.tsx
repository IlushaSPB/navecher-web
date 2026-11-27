import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cx } from '@/shared/lib/cx'
import { StatusTag } from '@/shared/ui'
import { usePhotoSrc } from '../model/usePhotoPreview'
import type { DraftPhoto } from '../model/types'
import s from './PhotoGrid.module.css'

type PhotoTileProps = {
  photo: DraftPhoto
  index: number
  open: boolean // показаны действия над фото
  onToggle(): void
  onCover(): void
  onRemove(): void
  onRetry(): void
}

// useMenuFocus — меню открылось: фокус на первое действие; закрылось — обратно на плитку.
function useMenuFocus(open: boolean) {
  const face = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open) menu.current?.querySelector('button')?.focus()
    else if (wasOpen.current) face.current?.focus()
    wasOpen.current = open
  }, [open])
  return { face, menu }
}

// PhotoTile — плитка фото: превью, «Обложка» на первом, загрузка, ошибка с «Повторить», действия по касанию.
export function PhotoTile({ photo, index, open, onToggle, onCover, onRemove, onRetry }: PhotoTileProps) {
  const src = usePhotoSrc(photo)
  const cover = index === 0
  const menuOpen = open && photo.status === 'done'
  const { face, menu } = useMenuFocus(menuOpen)
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && menuOpen) onToggle()
  }
  return (
    <div className={cx(s.tile, cover && s.cover)} onKeyDown={onKeyDown}>
      <button
        ref={face}
        type="button"
        className={s.face}
        aria-label={`Фото ${index + 1}: действия`}
        aria-expanded={photo.status === 'done' ? menuOpen : undefined}
        onClick={onToggle}
      >
        {src && <img className={s.img} src={src} alt="" draggable={false} />}
      </button>
      {cover && (
        <StatusTag tone="solid" className={s.tag}>
          Обложка
        </StatusTag>
      )}
      {photo.status === 'uploading' && (
        <div className={s.overlay} role="status">
          Загружаем…
        </div>
      )}
      {photo.status === 'error' && (
        <div className={cx(s.overlay, s.failed)} role="alert">
          <span>{photo.error ?? 'Не загрузилось'}</span>
          {!photo.fatal && (
            <button type="button" className={s.action} onClick={onRetry}>
              Повторить
            </button>
          )}
          <button type="button" className={s.action} onClick={onRemove}>
            Убрать
          </button>
        </div>
      )}
      {menuOpen && (
        // касание мимо действий закрывает меню
        <div ref={menu} className={cx(s.overlay, s.menu)} onClick={(e) => e.target === e.currentTarget && onToggle()}>
          {!cover && (
            <button type="button" className={s.action} onClick={onCover}>
              Сделать обложкой
            </button>
          )}
          <button type="button" className={s.action} onClick={onRemove}>
            Удалить
          </button>
        </div>
      )}
    </div>
  )
}
