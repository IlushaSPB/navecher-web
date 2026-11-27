import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { createItem, itemKeys } from '@/entities/item'
import { useDropSession } from '@/entities/session'
import { isApiError, NetworkError, type NewItem } from '@/shared/api'
import { useConfig } from '@/shared/config'
import { requestWriteAccess } from '@/shared/telegram'
import { buildNewItem, errorsFromApi, type FormErrors, type FormField } from '../lib/newItem'
import { useListing } from './listing'
import type { ListingFields } from './types'
import { useListingDraft, useSetDraftField } from './useListingDraft'
import { useListingRules } from './useListingRules'

const PUBLISH_KEY = ['listing', 'publish'] as const

// Поле формы → ключ ошибки: правка поля гасит его ошибку.
const ERROR_OF: Partial<Record<keyof ListingFields, FormField[]>> = {
  title: ['title'],
  brand: ['brand'],
  size: ['size'],
  color: ['color'],
  condition: ['condition', 'notes'],
  notes: ['notes'],
  priceRetail: ['priceRetail', 'priceRent', 'deposit'],
  metro: ['metro'],
  rentPercent: ['priceRent'],
  rentOwn: ['priceRent'],
  depositPercent: ['deposit'],
  measurements: ['measurements.bust', 'measurements.waist', 'measurements.hips', 'measurements.length'],
}

function publishErrors(e: unknown): FormErrors {
  if (isApiError(e, 'validation')) return errorsFromApi(e.fields)
  if (isApiError(e, 'unauthorized')) return { form: 'Сессия закончилась — войдите снова, черновик сохранён.' }
  if (e instanceof NetworkError) return { form: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.' }
  return { form: 'Не получилось опубликовать. Попробуйте ещё раз.' }
}

// publish — в мини-аппе сначала просим разрешить боту писать: ответ модерации придёт в Telegram.
async function publish(item: NewItem) {
  await requestWriteAccess()
  return createItem(item)
}

// usePublishing — идёт публикация: на это время шаг 2 нельзя покинуть кнопкой «Назад».
export const usePublishing = () => useIsMutating({ mutationKey: PUBLISH_KEY }) > 0

// useFormFields — поля черновика; цвет — только если он есть в /api/config (список цветов мог смениться).
function useFormFields(fields: ListingFields): ListingFields {
  const colors = useConfig().config?.colors
  return useMemo(() => {
    if (!colors || fields.color === null || colors.some((c) => c.id === fields.color)) return fields
    return { ...fields, color: null }
  }, [fields, colors])
}

// useListingForm — шаг 2: поля черновика, ошибки у полей, отправка.
// Итог публикации пишется в черновик (store.finish) — даже если экран успели закрыть.
export function useListingForm() {
  const draft = useListingDraft()
  const fields = useFormFields(draft.fields)
  const { store, queue } = useListing()
  const rules = useListingRules()
  const setDraftField = useSetDraftField()
  const queryClient = useQueryClient()
  const dropSession = useDropSession()
  const [errors, setErrors] = useState<FormErrors>({})
  const [attempt, setAttempt] = useState(0) // неудачная отправка: форма переводит фокус на первую ошибку

  const mutation = useMutation({
    mutationKey: PUBLISH_KEY,
    mutationFn: publish,
    onSuccess: (created) => {
      queue.reset()
      store.finish(created)
      void queryClient.invalidateQueries({ queryKey: itemKeys.all }) // лента и «Мой гардероб»
    },
    onError: (e) => {
      const next = publishErrors(e)
      setErrors(next)
      setAttempt((n) => n + 1)
      // фото устарели или уже приложены: все фото заново, шаг 2 сам уведёт на шаг 1
      if (next.photos) {
        queue.reset()
        store.expireAll()
      }
      if (isApiError(e, 'unauthorized')) dropSession()
    },
  })

  const set = useCallback(
    <K extends keyof ListingFields>(field: K, value: ListingFields[K]) => {
      setDraftField(field, value)
      const cleared = ERROR_OF[field] ?? []
      setErrors((prev) => {
        const next = { ...prev, form: undefined }
        cleared.forEach((k) => delete next[k])
        return next
      })
    },
    [setDraftField],
  )

  const submit = () => {
    const built = buildNewItem({ ...draft, fields }, rules)
    if ('errors' in built) {
      setErrors(built.errors)
      setAttempt((n) => n + 1)
      return
    }
    setErrors({})
    mutation.mutate(built.item)
  }

  return { fields, rules, errors, attempt, set, submit, publishing: mutation.isPending }
}

export type ListingForm = ReturnType<typeof useListingForm>
