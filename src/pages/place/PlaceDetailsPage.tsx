import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth'
import {
  ListingDetailsForm,
  useExpiredPhotoCheck,
  usePhotoStep,
  usePublished,
  usePublishing,
} from '@/features/listing-create'
import { HeaderBack, Screen, Title } from '@/shared/ui'
import { PlaceHeader } from './PlaceHeader'
import { PlaceResult } from './PlaceResult'
import s from './place.module.css'

// PlaceDetailsPage — шаг 2 «Детали и цена». Без фото шага 1 (или они устарели) — обратно на шаг 1.
// Опубликовали — итог; черновик к этому времени уже стёрт (это делает сама публикация).
export function PlaceDetailsPage() {
  const { user } = useAuth()
  const { done, rules } = usePhotoStep()
  const created = usePublished()
  const publishing = usePublishing()
  useExpiredPhotoCheck()

  if (created) return <PlaceResult created={created} />
  if (done < rules.photosMin) return <Navigate to="/place" replace />
  // пока идёт публикация, «Назад» (и кнопку Telegram) не показываем: результат не потеряется, но и уйти незачем
  const back = publishing ? null : <HeaderBack label="Предыдущий шаг" fallback="/place" />
  return (
    <Screen>
      <PlaceHeader step={2} start={back} />
      <div className={s.intro}>
        <Title>Детали и цена</Title>
      </div>
      <ListingDetailsForm username={user?.username ?? ''} />
    </Screen>
  )
}
