import { useIsMutating } from '@tanstack/react-query'

// PUBLISH_KEY — ключ мутации «Опубликовать» (useListingForm).
export const PUBLISH_KEY = ['listing', 'publish'] as const

// usePublishing — идёт публикация: на это время шаг 2 нельзя покинуть кнопкой «Назад».
export const usePublishing = () => useIsMutating({ mutationKey: PUBLISH_KEY }) > 0
