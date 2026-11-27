import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PhotoGrid, ResetDraft, useDismissPublished, usePhotoStep } from '@/features/listing-create'
import { ActionBar, Button, HeaderClose, Note, Screen, Title } from '@/shared/ui'
import { PlaceHeader } from './PlaceHeader'
import s from './place.module.css'

const TIPS = [
  'Целиком — на вешалке или на себе',
  'Ткань и бирку с размером — крупно',
  'Все нюансы: затяжки, пятна, следы носки',
]

// PlacePhotosPage — шаг 1 «Разместить»: фото платья. Черновик сохраняется, крестик его не стирает.
export function PlacePhotosPage() {
  const navigate = useNavigate()
  const { rules, missing, canProceed, dropped } = usePhotoStep()
  const dismissPublished = useDismissPublished()

  // новый черновик: итог прошлой публикации шаг 2 больше не показывает
  useEffect(() => dismissPublished(), [dismissPublished])

  return (
    <Screen>
      <PlaceHeader step={1} start={<HeaderClose label="Закрыть, черновик сохранится" to="/" />} />
      <div className={s.intro}>
        <Title>Сдайте платье, которое ждёт своего вечера</Title>
        <Note>
          {rules.photosMin}–{rules.photosMax} фото при дневном свете. Честные фото экономят время на встрече.
        </Note>
        {dropped > 0 && missing > 0 && (
          <div role="alert">
            <Note className={s.warn}>
              Загруженные фото устарели на сервере — добавьте их снова. Остальные поля сохранены.
            </Note>
          </div>
        )}
      </div>
      <PhotoGrid />
      <ol className={s.tips}>
        {TIPS.map((tip, i) => (
          <li key={tip} className={s.tip}>
            <span className={s.tipNo} aria-hidden="true">
              {i + 1}
            </span>
            {tip}
          </li>
        ))}
      </ol>
      <p className={s.notice}>Первое платье проверяем за 24 часа. На время теста сервис не берёт комиссию.</p>
      <ResetDraft />
      <ActionBar>
        <Button disabled={!canProceed} onClick={() => navigate('/place/details')}>
          {missing > 0 ? `Ещё ${missing} фото` : 'Далее'}
        </Button>
      </ActionBar>
    </Screen>
  )
}
