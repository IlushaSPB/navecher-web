import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { clearFavorites } from '@/features/favorites'
import { clearListingDraft } from '@/features/listing-create'
import { Wardrobe } from '@/features/wardrobe'
import { Eyebrow, Screen, TextButton, Title } from '@/shared/ui'
import { DeleteAccount } from './DeleteAccount'
import s from './ProfilePage.module.css'

// ProfilePage — профиль: «Мой гардероб» и (дальше) «Мои сделки».
export function ProfilePage() {
  const { user, logout } = useAuth()
  const [logoutFailed, setLogoutFailed] = useState(false)
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
  // выход стирает черновик «Разместить» и избранное: на этом устройстве может войти другой человек.
  // Стираем только после ответа сервера: не вышли — данные остаются при пользователе.
  const signOut = async () => {
    const id = user?.id
    setLogoutFailed(false)
    try {
      await logout()
    } catch {
      setLogoutFailed(true)
      return
    }
    if (id !== undefined) {
      clearListingDraft(id)
      clearFavorites(id)
    }
  }
  return (
    <Screen>
      <header className={s.head}>
        <div className={s.top}>
          <Eyebrow tone="muted">Профиль{name && ` · ${name}`}</Eyebrow>
          <TextButton caps tone="muted" onClick={() => void signOut()}>
            Выйти
          </TextButton>
        </div>
        {logoutFailed && (
          <p className={s.error} role="alert">
            Не получилось выйти. Проверьте интернет и попробуйте ещё раз.
          </p>
        )}
        <Title size="l">Мой гардероб</Title>
      </header>
      <Wardrobe />
      <DeleteAccount />
      {/*
        Место для «Мои сделки» — зона Ростислава: виджет из features/my-deals (экспорт через его index.ts).
        Подключить здесь, под гардеробом: <MyDeals />. Сделки, заработок и рейтинг — внутри виджета.
      */}
    </Screen>
  )
}
