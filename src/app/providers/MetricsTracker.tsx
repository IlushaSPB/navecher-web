import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useConfig } from '@/shared/config'
import { hit, initMetrics, pageUrl } from '@/shared/lib/metrics'

// MetricsTracker — Яндекс Метрика: подключается по номеру из /api/config и считает переходы внутри SPA.
// Адрес — без фрагмента (#…): в мини-аппе там приходит initData.
export function MetricsTracker() {
  const id = useConfig().config?.metrikaId ?? ''
  const { pathname, search } = useLocation()

  useEffect(() => {
    if (id) initMetrics(id)
  }, [id])

  useEffect(() => {
    if (id) hit(pageUrl({ origin: window.location.origin, pathname, search }))
  }, [id, pathname, search])

  return null
}
