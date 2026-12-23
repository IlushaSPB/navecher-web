import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/features/auth'
import { clearFavorites } from '@/features/favorites'
import { clearListingDraft } from '@/features/listing-create'
import { isApiError, NetworkError } from '@/shared/api'
import { Button, Note, TextButton, TextLink } from '@/shared/ui'
import s from './ProfilePage.module.css'

// deleteErrorText — почему аккаунт не удалился.
function deleteErrorText(e: unknown): string {
  if (isApiError(e, 'conflict')) return 'Сейчас идёт аренда — удалить аккаунт можно после возврата платья и залога.'
  if (e instanceof NetworkError) return 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'
  return 'Не получилось удалить аккаунт. Попробуйте ещё раз.'
}

// DeleteAccount — удаление аккаунта (152-ФЗ) с подтверждением. После удаления стираем и то, что лежит
// на устройстве: черновик «Разместить» и избранное.
export function DeleteAccount() {
  const { user, deleteAccount } = useAuth()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  // прошлый запрос ушёл без ответа (нет связи): сервер мог успеть удалить аккаунт
  const lostReply = useRef(false)
  // подтверждение открылось — фокус на «Да, удалить» (кнопка UI-кита не принимает ref)
  const confirm = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (asking) confirm.current?.querySelector('button')?.focus()
  }, [asking])

  const erase = async () => {
    const id = user?.id
    setBusy(true)
    setError(null)
    try {
      await deleteAccount({ retryAfterLostReply: lostReply.current })
    } catch (e) {
      lostReply.current = lostReply.current || e instanceof NetworkError
      setError(e)
      setBusy(false)
      return
    }
    if (id !== undefined) {
      clearListingDraft(id)
      clearFavorites(id)
    }
  }

  return (
    <section className={s.account} aria-label="Аккаунт и данные">
      <TextLink to="/privacy">Персональные данные</TextLink>
      {!asking && (
        <TextButton caps tone="muted" onClick={() => setAsking(true)}>
          Удалить аккаунт
        </TextButton>
      )}
      {asking && (
        <div ref={confirm} className={s.confirm} role="group" aria-label="Подтвердите удаление аккаунта">
          <Note>
            Снимем все ваши платья и закроем открытые запросы, удалим фото, сообщения в сделках и историю действий.
            Вторая сторона прошлых сделок увидит их без вашего имени и контактов. Отменить удаление нельзя.
          </Note>
          <Button variant="secondary" disabled={busy} onClick={() => void erase()}>
            {busy ? 'Удаляем…' : 'Да, удалить аккаунт'}
          </Button>
          <TextButton caps tone="muted" onClick={() => setAsking(false)}>
            Не надо
          </TextButton>
        </div>
      )}
      {error !== null && (
        <p role="alert" className={s.error}>
          {deleteErrorText(error)}
        </p>
      )}
    </section>
  )
}
