// Первое поле с ошибкой в порядке формы: поле ввода (aria-invalid) или первая кнопка группы выбора (data-invalid).
const INVALID = '[aria-invalid="true"], [data-invalid] button'

// focusFirstError — прокрутить к первой ошибке и поставить в неё фокус; ошибок у полей нет — false.
export function focusFirstError(form: HTMLElement | null): boolean {
  const target = form?.querySelector<HTMLElement>(INVALID)
  if (!target) return false
  target.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  target.focus({ preventScroll: true })
  return true
}
