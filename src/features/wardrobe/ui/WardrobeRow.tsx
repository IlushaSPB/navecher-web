import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { itemTitle } from '@/entities/item'
import type { MyItem } from '@/shared/api'
import { rub } from '@/shared/lib/format'
import { AuthPhoto, StatusTag, TextButton } from '@/shared/ui'
import { REMOVE_QUESTION, STATUS } from '../lib/status'
import s from './Wardrobe.module.css'

type WardrobeRowProps = { item: MyItem; onRemove(id: number): void }

// Main — левая часть строки: платье в каталоге открывается по касанию, остальные — нет.
function Main({ item, children }: { item: MyItem; children: ReactNode }) {
  if (item.status !== 'active') return <div className={s.main}>{children}</div>
  return (
    <Link to={`/items/${item.id}`} className={s.main}>
      {children}
    </Link>
  )
}

// useConfirmFocus — подтверждение открылось: фокус на «Да, снять»; отменили — обратно на «Снять».
function useConfirmFocus(confirming: boolean) {
  const remove = useRef<HTMLDivElement>(null)
  const confirm = useRef<HTMLDivElement>(null)
  const wasConfirming = useRef(false)
  useEffect(() => {
    if (confirming) confirm.current?.querySelector('button')?.focus()
    else if (wasConfirming.current) remove.current?.querySelector('button')?.focus()
    wasConfirming.current = confirming
  }, [confirming])
  return { remove, confirm }
}

// WardrobeRow — вещь в «Моём гардеробе»: обложка, название, размер и цена, статус, «Снять» с подтверждением.
export function WardrobeRow({ item, onRemove }: WardrobeRowProps) {
  const [confirming, setConfirming] = useState(false)
  const refs = useConfirmFocus(confirming)
  const status = STATUS[item.status]
  const title = itemTitle(item)
  return (
    <li className={s.row}>
      <Main item={item}>
        {/* обложка из гардероба (/api/me/items/{id}/photo) отдаётся только владелице — грузим с токеном */}
        <AuthPhoto className={s.thumb} src={item.photo} alt="" />
        <span className={s.text}>
          <span className={s.title}>{title}</span>
          <span className={s.meta}>{[item.size, `${rub(item.priceRent)} / вечер`].filter(Boolean).join(' · ')}</span>
        </span>
      </Main>
      <div ref={refs.remove} className={s.side}>
        <StatusTag tone={status.tone}>{status.label}</StatusTag>
        {!confirming && (
          <TextButton caps tone="muted" aria-label={`Снять «${title}»`} onClick={() => setConfirming(true)}>
            Снять
          </TextButton>
        )}
      </div>
      {confirming && (
        <div ref={refs.confirm} className={s.confirm} role="group" aria-label="Подтвердите снятие">
          <span className={s.question}>{REMOVE_QUESTION[item.status]}</span>
          <TextButton caps onClick={() => onRemove(item.id)}>
            Да, снять
          </TextButton>
          <TextButton caps tone="muted" onClick={() => setConfirming(false)}>
            Отмена
          </TextButton>
        </div>
      )}
    </li>
  )
}
