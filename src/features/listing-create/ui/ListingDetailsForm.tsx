import { useEffect, useRef, type FormEvent } from 'react'
import { ActionBar, Button } from '@/shared/ui'
import { fieldErrorCount } from '../lib/newItem'
import { focusFirstError } from '../lib/focusFirstError'
import { useListingForm } from '../model/useListingForm'
import { BasicsFields } from './BasicsFields'
import { ConditionFields, MeasureFields } from './ConditionFields'
import { ContactField } from './ContactField'
import { FieldError } from './FormGroup'
import { DepositFields, RentFields, RetailMetroFields } from './PriceFields'
import s from './form.module.css'

type ListingDetailsFormProps = {
  username: string // ник владелицы в Telegram; пусто — свяжемся через бота
}

// ListingDetailsForm — шаг 2 «Детали и цена» и «Опубликовать». Итог публикации — в usePublished.
export function ListingDetailsForm({ username }: ListingDetailsFormProps) {
  const form = useListingForm()
  const { errors, publishing, attempt } = form
  const ref = useRef<HTMLFormElement>(null)
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    form.submit()
  }

  // неудачная отправка: к первому полю с ошибкой — иначе ошибка вверху формы не видна у кнопки
  useEffect(() => {
    if (attempt > 0) focusFirstError(ref.current)
  }, [attempt])

  const invalid = fieldErrorCount(errors)
  const summary = errors.photos ?? (invalid > 0 ? `Проверьте поля: ${invalid}` : errors.form)
  return (
    <form ref={ref} noValidate onSubmit={onSubmit} aria-label="Детали и цена" className={s.form}>
      <BasicsFields form={form} />
      <MeasureFields form={form} />
      <ConditionFields form={form} />
      <RetailMetroFields form={form} />
      <RentFields form={form} />
      <DepositFields form={form} />
      <ContactField username={username} />
      {summary && (
        <div className={s.formError}>
          <FieldError text={summary} />
        </div>
      )}
      <ActionBar>
        <Button type="submit" disabled={publishing} aria-busy={publishing}>
          {publishing ? 'Публикуем…' : 'Опубликовать'}
        </Button>
      </ActionBar>
    </form>
  )
}
