import { useRef } from 'react'
import { useMyItems } from '@/entities/item'
import { ButtonLink, Note, Skeleton, TextButton } from '@/shared/ui'
import { hasBookings, useRemoveMyItem } from '../model/useRemoveMyItem'
import { WardrobeRow } from './WardrobeRow'
import s from './Wardrobe.module.css'

function WardrobeSkeleton() {
  return (
    <ul className={s.list} aria-label="Загружаем гардероб">
      {[0, 1].map((i) => (
        <li key={i} className={s.row}>
          <Skeleton className={s.thumb} />
        </li>
      ))}
    </ul>
  )
}

function WardrobeEmpty() {
  return (
    <div className={s.empty}>
      <Note>Здесь появятся платья, которые вы сдаёте. Первое проверим за сутки.</Note>
      <ButtonLink to="/place">Сдать платье</ButtonLink>
    </div>
  )
}

// Wardrobe — «Мой гардероб»: свои платья со статусом проверки и «Снять».
export function Wardrobe() {
  const { data: items, isPending, isError, refetch } = useMyItems()
  const remove = useRemoveMyItem()
  const list = useRef<HTMLUListElement>(null)
  // строка со снятым платьем пропадает вместе с кнопкой — фокус переносим на список, а не теряем
  const onRemove = (id: number) => {
    list.current?.focus()
    remove.mutate(id)
  }

  if (isPending) return <WardrobeSkeleton />
  if (isError)
    return (
      <div className={s.empty}>
        <Note>Не получилось загрузить гардероб.</Note>
        <TextButton onClick={() => void refetch()}>Повторить</TextButton>
      </div>
    )
  if (items.length === 0) return <WardrobeEmpty />
  return (
    <>
      {remove.isError && (
        <p role="alert" className={s.error}>
          {hasBookings(remove.error)
            ? 'Платье ждёт подтверждённая аренда — снять его можно после возврата.'
            : 'Не получилось снять платье. Попробуйте ещё раз.'}
        </p>
      )}
      <ul ref={list} className={s.list} tabIndex={-1} aria-label="Мой гардероб">
        {items.map((item) => (
          <WardrobeRow key={item.id} item={item} onRemove={onRemove} />
        ))}
      </ul>
    </>
  )
}
