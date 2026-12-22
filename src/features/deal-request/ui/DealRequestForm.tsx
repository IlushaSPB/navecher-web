import { useRef, useState, type FormEvent } from 'react'
import type { Deal, Item } from '@/shared/api'
import { useConfig } from '@/shared/config'
import { rub } from '@/shared/lib/format'
import type { IsoDate } from '@/shared/lib/date'
import { Button, Field, Receipt, ReceiptRow, ReceiptTotal, TextArea } from '@/shared/ui'
import { requestErrorText } from '../lib/errors'
import { useCreateDeal } from '../model/useCreateDeal'
import s from './DealRequestForm.module.css'

// DEFAULT_DEAL_RULES — запасная копия /api/config → deal, пока настройки не пришли (источник — internal/deal).
const DEFAULT_DEAL_RULES = { messageMax: 500 } as const

type DealRequestFormProps = { item: Item; day: IsoDate; onCreated(deal: Deal): void }

// DealRequestForm — пара слов владелице и расчёт при встрече; «Отправить запрос».
export function DealRequestForm({ item, day, onCreated }: DealRequestFormProps) {
  const [message, setMessage] = useState('')
  const max = useConfig().config?.deal.messageMax ?? DEFAULT_DEAL_RULES.messageMax
  const create = useCreateDeal()
  // два касания подряд успевают до перерисовки, isPending из замыкания ещё false — держим флаг в ref
  const sending = useRef(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (sending.current) return
    sending.current = true
    create.mutate(
      { itemId: item.id, day, message: message.trim() },
      { onSuccess: onCreated, onSettled: () => (sending.current = false) },
    )
  }
  return (
    <form className={s.form} onSubmit={submit}>
      <Field label="Пара слов владелице" hint="Повод, ваш рост и размер, удобное метро.">
        <TextArea
          value={message}
          maxLength={max}
          rows={4}
          placeholder="Корпоратив в пятницу, рост 168, обычно ношу S"
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <Receipt>
        <ReceiptRow label="Аренда за вечер" value={rub(item.priceRent)} />
        {item.deposit > 0 && <ReceiptRow label="Залог, вернётся после возврата" value={rub(item.deposit)} />}
        <ReceiptTotal label="При встрече" value={rub(item.priceRent + item.deposit)} />
      </Receipt>
      {create.isError && (
        <p role="alert" className={s.error}>
          {requestErrorText(create.error)}
        </p>
      )}
      <Button type="submit" disabled={create.isPending}>
        {create.isPending ? 'Отправляем…' : 'Отправить запрос'}
      </Button>
      <p className={s.note}>
        Платите только при встрече, после примерки. Контакты откроются, когда владелица подтвердит.
      </p>
    </form>
  )
}
