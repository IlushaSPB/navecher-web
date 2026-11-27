import type { CreatedItem } from '@/shared/api'
import { ActionBar, ButtonLink, Eyebrow, HeaderClose, Note, Screen, TaskHeader, Title } from '@/shared/ui'
import s from './place.module.css'

// PlaceResult — итог размещения: пока у владелицы нет одобренной вещи — платье на проверке (pending),
// после первого одобрения — сразу в каталоге (active). Решает сервер, экран показывает его статус.
export function PlaceResult({ created }: { created: CreatedItem }) {
  const pending = created.status === 'pending'
  return (
    <Screen>
      <TaskHeader title="Разместить" start={<HeaderClose to="/" />} divider={false} />
      <div className={s.result} role="status">
        <Eyebrow tone="accent">{pending ? 'Отправлено' : 'Опубликовано'}</Eyebrow>
        <Title>{pending ? 'Платье на проверке' : 'Платье в каталоге'}</Title>
        <Note>
          {pending
            ? 'Ответим в Telegram в течение суток. Пока платье видно только вам — в профиле.'
            : 'Его уже видят в ленте. Запросы на вечер придут в Telegram.'}
        </Note>
      </div>
      <ActionBar>
        {pending ? (
          <ButtonLink to="/profile">В профиль</ButtonLink>
        ) : (
          <>
            <ButtonLink to={`/items/${created.id}`}>Открыть платье</ButtonLink>
            <ButtonLink to="/profile" variant="secondary">
              В профиль
            </ButtonLink>
          </>
        )}
      </ActionBar>
    </Screen>
  )
}
