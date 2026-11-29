import { useAuth } from '@/features/auth'
import { clearFavorites } from '@/features/favorites'
import { clearListingDraft } from '@/features/listing-create'
import { Wardrobe } from '@/features/wardrobe'
import { Eyebrow, Screen, TextButton, Title } from '@/shared/ui'
import s from './ProfilePage.module.css'

// ProfilePage — профиль: «Мой гардероб» и (дальше) «Мои сделки».
export function ProfilePage() {
  const { user, logout } = useAuth()
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
  // выход стирает черновик «Разместить» и избранное: на этом устройстве может войти другой человек
  const signOut = () => {
    if (user) {
      clearListingDraft(user.id)
      clearFavorites(user.id)
    }
    void logout()
  }
  return (
    <Screen>
      <header className={s.head}>
        <div className={s.top}>
          <Eyebrow tone="muted">Профиль{name && ` · ${name}`}</Eyebrow>
          <TextButton caps tone="muted" onClick={signOut}>
            Выйти
          </TextButton>
        </div>
        <Title size="l">Мой гардероб</Title>
      </header>
      <Wardrobe />
      {/*
        Место для «Мои сделки» — зона Ростислава: виджет из features/my-deals (экспорт через его index.ts).
        Подключить здесь, под гардеробом: <MyDeals />. Сделки, заработок и рейтинг — внутри виджета.
      */}
    </Screen>
  )
}
