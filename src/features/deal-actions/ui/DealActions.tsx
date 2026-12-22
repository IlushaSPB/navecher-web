import { useEffect, useRef, useState } from 'react'
import type { Deal, DealAction } from '@/shared/api'
import { ActionBar, Button, TextButton } from '@/shared/ui'
import { actionErrorText, actionView } from '../lib/actions'
import { useDealAction } from '../model/useDealAction'
import s from './DealActions.module.css'

// DealActions — кнопки шагов, которые сервер разрешил (deal.actions), внизу экрана. Необратимые шаги —
// после подтверждения. Ошибка видна и тогда, когда кнопок не осталось (вторая сторона успела раньше).
export function DealActions({ deal }: { deal: Deal }) {
  const act = useDealAction(deal)
  const [asking, setAsking] = useState<DealAction | null>(null)
  const buttons = useRef<HTMLDivElement>(null)
  const lastAsked = useRef<DealAction | null>(null)
  // сделка обновилась (вторая сторона успела раньше) и шага больше нет — вопрос про него убираем
  const stale = asking !== null && !deal.actions.includes(asking)
  useEffect(() => {
    if (stale) setAsking(null)
  }, [stale])
  // вопрос закрыли — фокус обратно на кнопку, с которой он открылся, а не в никуда
  useEffect(() => {
    if (asking !== null || !lastAsked.current) return
    buttons.current?.querySelector<HTMLButtonElement>(`[data-action="${lastAsked.current}"]`)?.focus()
    lastAsked.current = null
  }, [asking])
  if (deal.actions.length === 0 && !act.isError) return null

  const ask = (a: DealAction) => {
    lastAsked.current = a
    setAsking(a)
  }
  const run = (a: DealAction) => {
    setAsking(null)
    act.mutate(a)
  }
  return (
    <ActionBar>
      <div ref={buttons} className={s.actions}>
        {act.isError && (
          <p role="alert" className={s.error}>
            {actionErrorText(act.error)}
          </p>
        )}
        {asking && !stale ? (
          <ConfirmStep deal={deal} action={asking} busy={act.isPending} onYes={run} onNo={() => setAsking(null)} />
        ) : (
          deal.actions.map((a) => {
            const view = actionView(a, deal.role, deal.status)
            return (
              <Button
                key={a}
                data-action={a}
                variant={view.variant}
                disabled={act.isPending}
                onClick={() => (view.confirm ? ask(a) : run(a))}
              >
                {view.label}
              </Button>
            )
          })
        )}
      </div>
    </ActionBar>
  )
}

type ConfirmStepProps = { deal: Deal; action: DealAction; busy: boolean; onYes(a: DealAction): void; onNo(): void }

// ConfirmStep — вопрос перед шагом; фокус — на «Да», чтобы клавиатура и читалка не потерялись.
function ConfirmStep({ deal, action, busy, onYes, onNo }: ConfirmStepProps) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.querySelector('button')?.focus(), [])
  const view = actionView(action, deal.role, deal.status)
  return (
    <div ref={box} className={s.confirm} role="group" aria-label="Подтвердите шаг">
      <p>{view.confirm}</p>
      <Button variant="secondary" onClick={() => onYes(action)} disabled={busy}>
        Да, {view.label.toLowerCase()}
      </Button>
      <TextButton caps tone="muted" onClick={onNo}>
        Не надо
      </TextButton>
    </div>
  )
}
