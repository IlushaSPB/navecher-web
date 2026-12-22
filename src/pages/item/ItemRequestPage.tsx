import { useNavigate } from 'react-router-dom'
import { ItemSummary } from '@/entities/item'
import { useCatalogFilters } from '@/features/catalog-filters'
import { DealRequestForm } from '@/features/deal-request'
import type { Item } from '@/shared/api'
import { dateLong } from '@/shared/lib/format'
import { HeaderClose, Note, Screen, Section, Skeleton, TaskHeader, TextLink } from '@/shared/ui'
import { ItemGate } from './ItemGate'
import s from './ItemRequestPage.module.css'

const TITLE = 'Запрос на вечер'

// ItemRequestPage — запрос владелице на вечер из адреса (?date=): пара слов и расчёт при встрече.
export function ItemRequestPage() {
  return (
    <ItemGate title={TITLE} skeleton={<RequestSkeleton />}>
      {(item) => <ItemRequest item={item} />}
    </ItemGate>
  )
}

function ItemRequest({ item }: { item: Item }) {
  const navigate = useNavigate()
  const { filters, hrefTo } = useCatalogFilters()
  const { date } = filters
  return (
    <Screen>
      <TaskHeader title={TITLE} start={<HeaderClose to={hrefTo(`/items/${item.id}`)} />} />
      <Section className={s.body}>
        <ItemSummary item={item} />
        {date ? (
          <>
            <div className={s.date}>
              <span>Вечер: {dateLong(date)}</span>
              <TextLink caps to={hrefTo(`/items/${item.id}/calendar`)}>
                Изменить
              </TextLink>
            </div>
            {/* сделка создана — дальше её страница; запрос из истории не нужен, поэтому replace */}
            <DealRequestForm item={item} day={date} onCreated={(d) => navigate(`/deals/${d.id}`, { replace: true })} />
          </>
        ) : (
          <Note>
            Сначала выберите дату — <TextLink to={hrefTo(`/items/${item.id}/calendar`)}>свободные вечера</TextLink>.
          </Note>
        )}
      </Section>
    </Screen>
  )
}

function RequestSkeleton() {
  return (
    <Screen>
      <TaskHeader title={TITLE} />
      <Section className={s.body}>
        <Skeleton className={s.skeleton} />
      </Section>
    </Screen>
  )
}
