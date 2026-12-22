import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/shared/test'
import { PrivacyPage } from './PrivacyPage'

describe('PrivacyPage — политика обработки персональных данных', () => {
  it('что храним, где, сколько и как удалить; редакция с датой', () => {
    renderRoute(<PrivacyPage />)
    for (const title of [
      'Какие данные мы получаем',
      'Где хранятся и кому передаются',
      'Сколько храним',
      'Ваши права',
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
    expect(screen.getByText(/кнопкой «Удалить аккаунт» в профиле или командой \/delete_me/)).toBeInTheDocument()
    expect(screen.getByText(/Редакция от/)).toBeInTheDocument()
  })
})
