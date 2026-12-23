import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth'
import { useConfig } from '@/shared/config'
import { hit, initMetrics, pageUrl } from '@/shared/lib/metrics'

// MetricsTracker — Яндекс Метрика: подключается по номеру из /api/config и считает переходы внутри SPA.
// Только после согласия с политикой (её cookies — персональные данные): у гостей и до «Принимаю» не грузится.
// Адрес — без фрагмента (#…): в мини-аппе там приходит initData.
export function MetricsTracker() {
  const { status, user } = useAuth()
  const metrikaId = useConfig().config?.metrikaId ?? ''
  const consented = status === 'authenticated' && user?.consentRequired === false
  const id = consented ? metrikaId : ''
  const { pathname, search } = useLocation()

  useEffect(() => {
    if (id) initMetrics(id)
  }, [id])

  useEffect(() => {
    if (id) hit(pageUrl({ origin: window.location.origin, pathname, search }))
  }, [id, pathname, search])

  return null
}
