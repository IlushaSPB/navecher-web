import { useState } from 'react'
import { monthOf, type IsoDate, type IsoMonth } from './date'

// useShownMonth — какой месяц показывает календарь: пока его не листали — месяц fallbackDate
// (выбранной даты или сегодня), дальше — тот, куда пролистали. reset — снова к fallbackDate.
export function useShownMonth(fallbackDate: IsoDate) {
  const [browsed, setBrowsed] = useState<IsoMonth | null>(null)
  return { month: browsed ?? monthOf(fallbackDate), setMonth: setBrowsed, reset: () => setBrowsed(null) }
}
