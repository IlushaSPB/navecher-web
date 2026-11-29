import { http } from 'msw'
import { apiError } from './respond'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

// csrfHandlers — как защита от CSRF на сервере: меняющие запросы к /api — только с Content-Type: application/json,
// multipart — только загрузка фото (POST /api/uploads). Подходящий запрос идёт дальше к обработчикам раздела.
export const csrfHandlers = [
  http.all('/api/*', ({ request }) => {
    if (SAFE.has(request.method)) return
    const type = request.headers.get('Content-Type') ?? ''
    const upload = request.method === 'POST' && new URL(request.url).pathname === '/api/uploads'
    if (type.startsWith('application/json') || (upload && type.startsWith('multipart/form-data'))) return
    return apiError(403, 'forbidden', 'state-changing request must be application/json')
  }),
]
