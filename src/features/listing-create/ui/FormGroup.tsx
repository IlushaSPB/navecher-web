import type { ReactNode } from 'react'
import { cx } from '@/shared/lib/cx'
import s from './form.module.css'

type FormGroupProps = {
  label: ReactNode // подпись капсом над группой
  error?: string
  hint?: ReactNode
  className?: string
  children: ReactNode
}

// FormGroup — блок шага 2: подпись капсом, ячейки или поля, подсказка и ошибка под ними.
// Роль group с подписью для скринридера даёт сам выбор внутри (SegmentedChoice, SwatchChoice).
export function FormGroup({ label, error, hint, className, children }: FormGroupProps) {
  return (
    <div className={cx(s.group, className)} data-invalid={error ? true : undefined}>
      <div className={s.label}>{label}</div>
      {children}
      {hint !== undefined && <div className={s.hint}>{hint}</div>}
      <FieldError text={error} />
    </div>
  )
}

// FieldError — ошибка у поля ягодным цветом; скринридер прочтёт её сразу.
export function FieldError({ text }: { text?: string }) {
  if (!text) return null
  return (
    <span role="alert" className={s.error}>
      {text}
    </span>
  )
}
