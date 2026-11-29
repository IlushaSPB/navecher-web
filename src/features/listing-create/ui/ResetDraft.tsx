import { useEffect, useRef, useState } from 'react'
import { TextButton } from '@/shared/ui'
import { usePhotoStep } from '../model/usePhotoStep'
import { useResetDraft } from '../model/useResetDraft'
import s from './ResetDraft.module.css'

// ResetDraft — «Начать заново» на шаге 1: стирает фото и поля черновика после подтверждения.
export function ResetDraft() {
  const { touched } = usePhotoStep()
  const reset = useResetDraft()
  const [confirming, setConfirming] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const wasConfirming = useRef(false)

  // подтверждение открылось — фокус на «Да, стереть»; отменили — обратно на «Начать заново»
  useEffect(() => {
    if (confirming || wasConfirming.current) box.current?.querySelector('button')?.focus()
    wasConfirming.current = confirming
  }, [confirming])

  if (!touched) return null
  return (
    <div ref={box} className={s.box}>
      {confirming ? (
        <div className={s.confirm} role="group" aria-label="Подтвердите, что начинаете заново">
          <span className={s.question}>Стереть фото и заполненные поля?</span>
          <TextButton
            caps
            onClick={() => {
              reset()
              setConfirming(false)
            }}
          >
            Да, стереть
          </TextButton>
          <TextButton caps tone="muted" onClick={() => setConfirming(false)}>
            Отмена
          </TextButton>
        </div>
      ) : (
        <TextButton caps tone="muted" onClick={() => setConfirming(true)}>
          Начать заново
        </TextButton>
      )}
    </div>
  )
}
