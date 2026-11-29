import { useEffect, useRef } from 'react'
import { widgetAuthUrl } from '../lib/loginRedirect'
import s from './auth.module.css'

type TelegramLoginButtonProps = {
  botUsername: string
  next: string // куда вернуть после входа — уже проверенный safeNext путь
}

// TelegramLoginButton — Telegram Login Widget в режиме перехода (data-auth-url): после подтверждения виджет
// уводит браузер на /api/auth/telegram?next=…&id=…&hash=…, сервер проверяет подпись, ставит HttpOnly-куку
// и возвращает на next. Колбэк data-onauth не используем: виджет вызывает его через eval, а CSP его запрещает.
// Работает только на домене, заданном боту в @BotFather (/setdomain).
export function TelegramLoginButton({ botUsername, next }: TelegramLoginButtonProps) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.dataset.telegramLogin = botUsername
    script.dataset.size = 'large'
    script.dataset.radius = '0'
    script.dataset.requestAccess = 'write'
    script.dataset.authUrl = widgetAuthUrl(next)
    el.appendChild(script)
    return () => el.replaceChildren()
  }, [botUsername, next])

  return <div ref={box} className={s.widget} />
}
