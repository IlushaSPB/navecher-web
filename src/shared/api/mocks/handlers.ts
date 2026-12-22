import { authHandlers } from './auth'
import { catalogHandlers } from './catalog'
import { configHandlers } from './config'
import { csrfHandlers } from './csrf'
import { dealHandlers } from './deal'
import { listingHandlers } from './listing'

// Все моки API. Новый раздел — свой файл рядом (orders.ts → ordersHandlers) и строка здесь.
// csrfHandlers — первыми: проверяют Content-Type меняющих запросов, как сервер.
export const handlers = [
  ...csrfHandlers,
  ...configHandlers,
  ...authHandlers,
  ...catalogHandlers,
  ...listingHandlers,
  ...dealHandlers,
]
