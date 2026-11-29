import { useDraftSession } from './draftSession'

// useDismissPublished — шаг 1 открыт заново: итог прошлой публикации больше не показываем.
export function useDismissPublished() {
  const { store } = useDraftSession()
  return store.dismissPublished
}
