import { useCallback } from 'react'
import { resetDraftSession, useDraftSession } from './draftSession'

// useResetDraft — «Начать заново»: стереть черновик и исходники фото.
export function useResetDraft() {
  const session = useDraftSession()
  return useCallback(() => resetDraftSession(session), [session])
}
