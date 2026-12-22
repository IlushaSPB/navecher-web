import { isApiError, isConflict, NetworkError } from '@/shared/api'

// requestErrorText — почему запрос на вечер не ушёл, по-русски. Причины 409 — см. CONFLICT.
export function requestErrorText(e: unknown): string {
  if (e instanceof NetworkError) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
  if (isConflict(e, 'dayBooked')) return 'Этот вечер уже занят — выберите другую дату.'
  if (isConflict(e, 'duplicateRequest')) return 'Запрос на этот вечер вы уже отправили — владелица ответит.'
  if (isApiError(e, 'too_many_requests'))
    return 'Сегодня вы отправили много запросов. Дождитесь ответов или попробуйте завтра.'
  if (isApiError(e, 'forbidden')) return 'Это платье нельзя запросить.'
  if (isApiError(e, 'not_found')) return 'Платье уже недоступно.'
  if (isApiError(e, 'validation')) {
    if (e.fields.day) return 'Эту дату выбрать нельзя — выберите другую.'
    if (e.fields.message) return 'Сообщение слишком длинное.'
  }
  return 'Не получилось отправить запрос. Попробуйте ещё раз.'
}
