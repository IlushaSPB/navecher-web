import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Note, Screen, TextLink, Title, Wordmark } from '@/shared/ui'
import { useAuth } from '../model/AuthContext'
import s from './auth.module.css'

// ConsentGate — вошедший ещё не соглашался с текущей редакцией политики (Mini App входит сам, без экрана
// входа; или политика обновилась): вместо экранов — политика коротко и «Принимаю». Саму политику
// (/privacy) открыть можно и до согласия.
export function ConsentGate({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const { pathname } = useLocation()
  if (status !== 'authenticated' || !user?.consentRequired || pathname === '/privacy') return children
  return <ConsentScreen />
}

function ConsentScreen() {
  const { acceptPolicy } = useAuth()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const accept = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await acceptPolicy()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Screen>
      <div className={s.consent}>
        <Wordmark size="l" />
        <Title size="m">Персональные данные</Title>
        <Note center>
          Чтобы бронировать и сдавать платья, нужно ваше согласие на обработку персональных данных: имя и username из
          Telegram, ваши платья, запросы и сделки, а также cookies Яндекс Метрики — она считает посещения.
        </Note>
        <TextLink to="/privacy">Политика обработки персональных данных</TextLink>
        <Button disabled={busy} onClick={() => void accept()}>
          {busy ? 'Сохраняем…' : 'Принимаю'}
        </Button>
        {failed && (
          <p role="alert" className={s.error}>
            Не получилось сохранить согласие. Попробуйте ещё раз.
          </p>
        )}
        <Note center>Не согласны — просто закройте приложение. Удалить аккаунт можно в боте: /delete_me.</Note>
      </div>
    </Screen>
  )
}
