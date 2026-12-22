import { useEffect, useRef } from 'react'
import { Note } from '@/shared/ui'
import { widgetAuthUrl } from '../lib/loginRedirect'
import { useLoginState } from '../model/useLoginState'
import { authErrorText } from '../model/session'
import s from './auth.module.css'

type TelegramLoginButtonProps = {
  botUsername: string
  next: string // куда вернуть после входа — уже проверенный safeNext путь
}

// TelegramLoginButton — Telegram Login Widget в режиме перехода (data-auth-url): после подтверждения виджет
// уводит браузер на /api/auth/telegram?next=…&state=…&id=…&hash=…, сервер сверяет state со своей кукой,
// проверяет подпись, ставит HttpOnly-куку и возвращает на next. Без state виджет не показываем.
// Колбэк data-onauth не используем: виджет вызывает его через eval, а CSP его запрещает.
// Работает только на домене, заданном боту в @BotFather (/setdomain).
export function TelegramLoginButton({ botUsername, next }: TelegramLoginButtonProps) {
  const box = useRef<HTMLDivElement>(null)
  const { data: state, error } = useLoginState()

  useEffect(() => {
    const el = box.current
    if (!el || !state) return
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.dataset.telegramLogin = botUsername
    script.dataset.size = 'large'
    script.dataset.radius = '0'
    script.dataset.requestAccess = 'write'
    script.dataset.authUrl = widgetAuthUrl(next, state)
    el.appendChild(script)
    return () => el.replaceChildren()
  }, [botUsername, next, state])

  if (error && !state) return <Note center>{authErrorText(error, { miniApp: false })}</Note>
  return <div ref={box} className={s.widget} />
}
