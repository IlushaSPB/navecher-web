import type { DealAction, DealRole, DealStatus } from '@/shared/api'
import { isApiError, isConflict, NetworkError } from '@/shared/api'

type ActionView = {
  label: string
  variant: 'primary' | 'secondary'
  confirm?: string // вопрос перед шагом, который не отменить
}

// actionView — кнопка шага сделки: подпись зависит от роли и шага (отмена запроса — «Отозвать запрос»).
export function actionView(a: DealAction, role: DealRole, status: DealStatus): ActionView {
  switch (a) {
    case 'confirm':
      return { label: 'Свободно — подтвердить', variant: 'primary' }
    case 'decline':
      return { label: 'Занято', variant: 'secondary', confirm: 'Ответить, что платье занято? Запрос закроется.' }
    case 'hand_over':
      return {
        label: 'Платье передано',
        variant: 'primary',
        confirm: 'Платье у арендатора? Отменить шаг будет нельзя.',
      }
    case 'return':
      return {
        label: 'Платье вернули, залог отдала',
        variant: 'primary',
        confirm: 'Платье вернули и залог отдан? Отменить шаг будет нельзя.',
      }
    case 'complete':
      return { label: 'Залог получила', variant: 'primary' }
    case 'cancel':
      if (role === 'renter' && status === 'requested') {
        return {
          label: 'Отозвать запрос',
          variant: 'secondary',
          confirm: 'Отозвать запрос? Владелица увидит, что он отменён.',
        }
      }
      return {
        label: 'Отменить сделку',
        variant: 'secondary',
        confirm: 'Отменить сделку? Вторая сторона получит сообщение.',
      }
  }
}

// actionErrorText — почему шаг не прошёл. 409 — чаще всего вторая сторона успела раньше: сделку перезапросим;
// 404 при подтверждении — платье успели снять.
export function actionErrorText(e: unknown): string {
  if (e instanceof NetworkError) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
  if (isConflict(e, 'dayBooked')) return 'Этот вечер уже занят другой арендой.'
  if (isApiError(e, 'conflict')) return 'Сделка успела измениться — показываем, что сейчас.'
  if (isApiError(e, 'not_found')) return 'Платье уже снято с каталога.'
  return 'Не получилось. Попробуйте ещё раз.'
}
