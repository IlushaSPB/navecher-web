import { useConfig } from '@/shared/config'
import { TelegramLink } from '@/shared/telegram'

// ItemReportLink — жалоба на платье: бот открывается с /start report_<id>_web (обработчик жалоб — в боте).
// Бот не подключён — ссылки нет.
export function ItemReportLink({ itemId }: { itemId: number }) {
  const bot = useConfig().config?.botUsername
  if (!bot) return null
  return (
    <TelegramLink url={`https://t.me/${encodeURIComponent(bot)}?start=report_${itemId}_web`} tone="muted">
      Сообщить о проблеме
    </TelegramLink>
  )
}
