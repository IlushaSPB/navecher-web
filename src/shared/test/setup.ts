import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { tokenStore } from '@/shared/api'
import { server } from '@/shared/api/mocks/node'
import { resetDealMocks } from '@/shared/api/mocks/deal'
import { resetMockSessions } from '@/shared/api/mocks/session'

// Общая подготовка тестов: API отвечает моками из src/shared/api/mocks, запрос без мока — ошибка теста.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
  // сессия — в куке мока и токене в памяти: следующий тест начинает без входа
  resetMockSessions()
  resetDealMocks()
  tokenStore.clear()
})

afterAll(() => server.close())
