import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { DEAL_STATUS, dealHint, isActiveDeal, useDeal } from '@/entities/deal'
import { DealActions } from '@/features/deal-actions'
import { isApiError, type Deal } from '@/shared/api'
import { dateLong, rub } from '@/shared/lib/format'
import { TelegramLink } from '@/shared/telegram'
import {
  ActionBar,
  AuthPhoto,
  ButtonLink,
  HeaderBack,
  Note,
  PersonRow,
  Receipt,
  ReceiptRow,
  ReceiptTotal,
  Screen,
  Section,
  Skeleton,
  StatusTag,
  TaskHeader,
  TextButton,
  TextLink,
  Title,
} from '@/shared/ui'
import s from './DealPage.module.css'

const TITLE = 'Сделка'

// DealPage — сделка глазами одной из сторон: платье, вечер, расчёт, вторая сторона и шаги, которые можно сделать.
export function DealPage() {
  const id = Number(useParams().dealId)
  if (!Number.isInteger(id) || id <= 0) {
    return (
      <DealFallback>
        <Note>Такой сделки нет — или она не ваша.</Note>
      </DealFallback>
    )
  }
  return <DealLoader id={id} />
}

function DealLoader({ id }: { id: number }) {
  const { data: deal, isPending, error, refetch } = useDeal(id)
  if (isPending) return <DealSkeleton />
  if (error) {
    return (
      <DealFallback>
        {isApiError(error, 'not_found') ? (
          <Note>Такой сделки нет — или она не ваша.</Note>
        ) : (
          <>
            <Note>Не получилось загрузить сделку. Проверьте связь и попробуйте ещё раз.</Note>
            <TextButton onClick={() => void refetch()}>Повторить</TextButton>
          </>
        )}
      </DealFallback>
    )
  }
  return <DealDetails deal={deal} />
}

function DealDetails({ deal }: { deal: Deal }) {
  const status = DEAL_STATUS[deal.status]
  return (
    <Screen>
      <TaskHeader title={TITLE} start={<HeaderBack label="Назад к сделкам" fallback="/chats" />} />
      <Section className={s.head}>
        <AuthPhoto className={s.photo} src={deal.item.photo} alt="" />
        <div className={s.headText}>
          <StatusTag tone={status.tone}>{status.label}</StatusTag>
          <Title size="m">
            <TextLink to={`/items/${deal.item.id}`}>{deal.item.title}</TextLink>
          </Title>
          <p className={s.hint}>{dealHint(deal)}</p>
        </div>
      </Section>
      <Section title="Вечер">
        <p>{dateLong(deal.day)}</p>
        <Receipt>
          <ReceiptRow label="Аренда" value={rub(deal.item.priceRent)} />
          {deal.item.deposit > 0 && <ReceiptRow label="Залог" value={rub(deal.item.deposit)} />}
          <ReceiptTotal label="При встрече" value={rub(deal.item.priceRent + deal.item.deposit)} />
        </Receipt>
        {deal.item.metro && <p className={s.muted}>Встреча у метро {deal.item.metro}</p>}
      </Section>
      <Counterpart deal={deal} />
      <DealActions deal={deal} />
    </Screen>
  )
}

// Counterpart — вторая сторона: имя, сообщение из запроса и Telegram, когда контакты открыты.
function Counterpart({ deal }: { deal: Deal }) {
  const owner = deal.role === 'owner'
  const { displayName, telegramUrl } = deal.counterpart
  return (
    <Section title={owner ? 'Арендатор' : 'Владелица'}>
      <PersonRow name={displayName} />
      {deal.message && <blockquote className={s.message}>«{deal.message}»</blockquote>}
      {telegramUrl ? (
        <TelegramLink url={telegramUrl}>Написать в Telegram</TelegramLink>
      ) : (
        <p className={s.muted}>{contactHint(deal)}</p>
      )}
    </Section>
  )
}

// contactHint — почему ссылки на Telegram нет: ещё не подтвердили, сделка закрыта или у второй стороны нет username.
function contactHint(deal: Deal): string {
  if (deal.status === 'requested') {
    return deal.role === 'owner'
      ? 'Контакт арендатора откроется, когда вы подтвердите вечер.'
      : 'Контакты откроются, когда владелица подтвердит вечер.'
  }
  if (isActiveDeal(deal) || deal.status === 'completed') {
    return 'У второй стороны нет имени пользователя в Telegram — бот прислал вам её контакт в чате.'
  }
  return 'Сделка закрыта.'
}

function DealFallback({ children }: { children: ReactNode }) {
  return (
    <Screen>
      <TaskHeader title={TITLE} start={<HeaderBack label="Назад к сделкам" fallback="/chats" />} />
      <Section>{children}</Section>
      <ActionBar>
        <ButtonLink to="/chats" variant="secondary">
          Мои сделки
        </ButtonLink>
      </ActionBar>
    </Screen>
  )
}

function DealSkeleton() {
  return (
    <Screen>
      <TaskHeader title={TITLE} />
      <Section className={s.head}>
        <Skeleton className={s.photo} />
      </Section>
    </Screen>
  )
}
