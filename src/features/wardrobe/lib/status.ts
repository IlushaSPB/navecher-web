import type { MyItemStatus } from '@/shared/api'
import type { StatusTone } from '@/shared/ui'

// Подписи статусов вещи в «Моём гардеробе».
export const STATUS: Record<MyItemStatus, { label: string; tone: StatusTone }> = {
  pending: { label: 'На проверке', tone: 'muted' },
  active: { label: 'В каталоге', tone: 'accent' },
  rejected: { label: 'Не прошло проверку', tone: 'ink' },
}

// Вопрос перед «Снять»: снять можно в любом статусе, но из ленты пропадает только платье в каталоге.
export const REMOVE_QUESTION: Record<MyItemStatus, string> = {
  active: 'Снять с публикации? Платье пропадёт из ленты.',
  pending: 'Снять с проверки? Платье пропадёт из гардероба.',
  rejected: 'Убрать платье из гардероба?',
}
