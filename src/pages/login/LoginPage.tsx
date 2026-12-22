import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { DevLoginButton, redirectErrorText, safeNext, TelegramLoginButton, useAuth } from '@/features/auth'
import { useConfig } from '@/shared/config'
import { closeMiniApp, isMiniApp } from '@/shared/telegram'
import { Button, HeaderClose, Note, Screen, TaskHeader, Wordmark } from '@/shared/ui'
import s from './LoginPage.module.css'

// Способ входа: на сайте — виджет Telegram, в мини-аппе — повтор входа по initData.
function LoginOptions({ next }: { next: string }) {
  const { status, relaunch, loginWithMiniApp } = useAuth()
  const { config, failed } = useConfig()

  if (status === 'loading') return <Note center>Входим…</Note>
  if (relaunch) return <Button onClick={closeMiniApp}>Закрыть приложение</Button>
  if (isMiniApp()) return <Button onClick={() => void loginWithMiniApp()}>Войти через Telegram</Button>
  if (failed) return <Note center>Сервер не отвечает. Обновите страницу чуть позже.</Note>
  if (!config) return null
  return (
    <>
      {config.botUsername ? (
        <TelegramLoginButton botUsername={config.botUsername} next={next} />
      ) : (
        <Note center>Вход через Telegram пока не настроен.</Note>
      )}
      {config.devAuth && <DevLoginButton />}
    </>
  )
}

export function LoginPage() {
  const { status, error } = useAuth()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  // ошибка входа: из мини-аппа/вход для разработки — из AuthProvider, через виджет — в адресе (?error=auth)
  const shown = error ?? redirectErrorText(params.get('error'))

  if (status === 'authenticated') return <Navigate to={next} replace />

  return (
    <Screen>
      <TaskHeader title="Вход" start={<HeaderClose to="/" />} />
      <div className={s.body}>
        <div className={s.intro}>
          <Wordmark size="l" />
          <h1 className={s.lead}>Войдите через Telegram, чтобы бронировать и сдавать платья</h1>
        </div>
        <div className={s.options}>
          <LoginOptions next={next} />
          {shown && (
            <p className={s.error} role="alert">
              {shown}
            </p>
          )}
        </div>
        <Note center>
          Входя, вы принимаете{' '}
          <Link to="/rules" className={s.inlineLink}>
            правила аренды
          </Link>{' '}
          и соглашаетесь на обработку персональных данных по{' '}
          <Link to="/privacy" className={s.inlineLink}>
            политике
          </Link>
        </Note>
      </div>
    </Screen>
  )
}
