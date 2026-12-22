import { DealRow, isActiveDeal, useMyDeals } from '@/entities/deal'
import type { Deal } from '@/shared/api'
import { ButtonLink, Eyebrow, Note, Screen, Skeleton, TaskHeader, TextButton } from '@/shared/ui'
import s from './ChatsPage.module.css'

// ChatsPage — мои сделки: сначала идущие, потом завершённые. Чат сделки появится на её странице.
export function ChatsPage() {
  const { data: deals, isPending, isError, refetch } = useMyDeals()
  return (
    <Screen>
      <TaskHeader title="Сделки" />
      {isPending && <Skeleton className={s.skeleton} />}
      {isError && (
        <div className={s.empty}>
          <Note>Не получилось загрузить сделки.</Note>
          <TextButton onClick={() => void refetch()}>Повторить</TextButton>
        </div>
      )}
      {deals && deals.length === 0 && (
        <div className={s.empty}>
          <Note>Здесь появятся ваши запросы на вечер и запросы на ваши платья.</Note>
          <ButtonLink to="/">Выбрать платье</ButtonLink>
        </div>
      )}
      {deals && deals.length > 0 && <DealGroups deals={deals} />}
    </Screen>
  )
}

function DealGroups({ deals }: { deals: Deal[] }) {
  // идущие — по дате вечера (ближайший сверху), история — как пришла (свежие сверху)
  const active = deals.filter(isActiveDeal).sort((a, b) => a.day.localeCompare(b.day))
  const past = deals.filter((d) => !isActiveDeal(d))
  return (
    <>
      {active.length > 0 && <DealGroup title="Сейчас" deals={active} />}
      {past.length > 0 && <DealGroup title="История" deals={past} />}
    </>
  )
}

function DealGroup({ title, deals }: { title: string; deals: Deal[] }) {
  return (
    <section className={s.group} aria-label={title}>
      <Eyebrow tone="muted">{title}</Eyebrow>
      <ul className={s.list}>
        {deals.map((d) => (
          <DealRow key={d.id} deal={d} />
        ))}
      </ul>
    </section>
  )
}
