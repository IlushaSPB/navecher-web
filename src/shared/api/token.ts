import { writeStorage } from '@/shared/lib/storage'

// Токен сессии для Authorization: Bearer — только в памяти вкладки и только в Mini App
// (в iframe web.telegram.org кука сессии не доходит). На сайте сессия живёт в HttpOnly-куке, токена у SPA нет.
// Mini App входит по initData при каждом запуске, поэтому хранить токен между запусками не нужно.
let current: string | null = null

export const tokenStore = {
  get: (): string | null => current,
  set(token: string) {
    current = token
  },
  clear() {
    current = null
  },
}

// Раньше токен лежал в localStorage — его мог прочитать любой скрипт на странице.
const LEGACY_KEY = 'nv_token'

// dropLegacyToken — при запуске стирает токен, сохранённый прошлыми версиями.
export const dropLegacyToken = () => writeStorage(LEGACY_KEY, null)
