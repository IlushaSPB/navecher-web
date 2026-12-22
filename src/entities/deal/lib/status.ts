import type { Deal, DealStatus } from '@/shared/api'
import type { StatusTone } from '@/shared/ui'

// Подписи шагов сделки — одни для списка и страницы сделки.
export const DEAL_STATUS: Record<DealStatus, { label: string; tone: StatusTone }> = {
  requested: { label: 'Ждём ответа', tone: 'muted' },
  confirmed: { label: 'Подтверждено', tone: 'accent' },
  handed_over: { label: 'Платье у арендатора', tone: 'accent' },
  returned: { label: 'Вернули', tone: 'ink' },
  completed: { label: 'Завершена', tone: 'ink' },
  declined: { label: 'Занято', tone: 'muted' },
  cancelled: { label: 'Отменена', tone: 'muted' },
  expired: { label: 'Без ответа', tone: 'muted' },
  disputed: { label: 'Спор', tone: 'solid' },
}

// Сделка ещё идёт — её показываем первой в списке. Запрос или подтверждённая сделка без шагов у смотрящего
// (вечер прошёл: запрос истечёт, итог спросит бот) — уже история. Переданная и возвращённая идут и без кнопок:
// ждём шага второй стороны.
const ACTIVE: DealStatus[] = ['requested', 'confirmed', 'handed_over', 'returned', 'disputed']
const NEED_OWN_STEP: DealStatus[] = ['requested', 'confirmed']
export const isActiveDeal = (d: Pick<Deal, 'status' | 'actions'>) =>
  ACTIVE.includes(d.status) && !(NEED_OWN_STEP.includes(d.status) && d.actions.length === 0)

// dealHint — что сейчас происходит, глазами смотрящего (одна строка под статусом).
export function dealHint(d: Deal): string {
  const owner = d.role === 'owner'
  switch (d.status) {
    case 'requested':
      if (d.actions.length === 0) return 'Вечер прошёл без ответа — запрос скоро закроется.'
      return owner
        ? 'Свободно ли платье в этот вечер? Ответьте арендатору.'
        : 'Владелица ответит — обычно за пару часов.'
    case 'confirmed':
      return d.actions.length > 0
        ? 'Договоритесь о встрече — лучше накануне, чтобы успеть примерить.'
        : 'Как прошла аренда, бот спросил в Telegram.'
    case 'handed_over':
      return owner ? 'Когда платье вернут, отметьте возврат.' : 'Хорошего вечера! Вернуть — на следующий день.'
    case 'returned':
      return owner ? 'Ждём, когда арендатор подтвердит залог.' : 'Получили залог? Подтвердите — и сделка завершится.'
    case 'completed':
      return 'Аренда состоялась. Спасибо!'
    case 'declined':
      return owner ? 'Вы ответили: занято.' : 'В этот вечер платье занято. Посмотрите другие.'
    case 'cancelled':
      if (d.cancelledBy === 'me') return 'Вы отменили сделку.'
      return d.cancelledBy === 'counterpart' ? 'Вторая сторона отменила сделку.' : 'Сделка отменена.'
    case 'expired':
      return owner ? 'Запрос истёк без ответа.' : 'Владелица не ответила до вечера.'
    case 'disputed':
      return 'Разбираемся со спором — напишем в Telegram.'
  }
}
