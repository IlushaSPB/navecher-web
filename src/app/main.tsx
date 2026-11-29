import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/shared/styles/fonts'
import '@/shared/styles/global.css'
import { dropLegacyToken } from '@/shared/api'
import { initMiniApp } from '@/shared/telegram'
import { App } from './App'

// npm run dev:mock — ответы API подставляет MSW прямо в браузере, бэкенд не нужен.
// В сборку для прода этот код не попадает: MODE там всегда production.
async function enableMocks() {
  if (import.meta.env.MODE !== 'mock') return
  const { startMockWorker } = await import('@/shared/api/mocks/browser')
  await startMockWorker()
}

// Внутри Telegram — сразу убрать initData из адреса, готовность, полный экран и цвет шапки; на сайте ничего не делает.
initMiniApp()
// токен прошлых версий из localStorage — больше не храним
dropLegacyToken()

void enableMocks().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
