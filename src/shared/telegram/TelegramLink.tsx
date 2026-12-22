import type { ReactNode } from 'react'
import { TextAnchor, TextButton } from '@/shared/ui'
import { getMiniApp } from './webApp'

type TelegramLinkProps = { url: string; tone?: 'muted'; className?: string; children: ReactNode }

// TelegramLink — ссылка на t.me. В Mini App — через openTelegramLink: обычная ссылка открыла бы t.me прямо
// в окне приложения и увела из него. На сайте — внешняя ссылка. Не t.me — не показываем вовсе.
export function TelegramLink({ url, tone, className, children }: TelegramLinkProps) {
  if (!url.startsWith('https://t.me/')) return null
  const app = getMiniApp()
  if (app) {
    return (
      <TextButton tone={tone} className={className} onClick={() => app.openTelegramLink(url)}>
        {children}
      </TextButton>
    )
  }
  return (
    <TextAnchor href={url} rel="noopener noreferrer" tone={tone} className={className}>
      {children}
    </TextAnchor>
  )
}
