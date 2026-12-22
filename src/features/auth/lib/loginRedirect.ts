// safeNext — куда вернуть после входа: только путь своего сайта. Адрес разбираем так же, как браузер:
// «//evil.com», «/\evil.com», «/\t/evil.com» (табы и переводы строк он выбрасывает) и «javascript:» — чужие.
export function safeNext(raw: string | null): string {
  if (!raw) return '/'
  const origin = window.location.origin
  try {
    const url = new URL(raw, origin)
    return url.origin === origin ? url.pathname + url.search + url.hash : '/'
  } catch {
    return '/'
  }
}

export const loginPath = (next: string) => `/login?next=${encodeURIComponent(next)}`

// widgetAuthUrl — куда виджет Telegram отправит браузер после входа; свои поля (id, hash…) он допишет через «&».
// state — метка входа (useLoginState): сервер сверит её со своей кукой, чужая ссылка не пройдёт.
export const widgetAuthUrl = (next: string, state: string) =>
  `${window.location.origin}/api/auth/telegram?next=${encodeURIComponent(safeNext(next))}&state=${encodeURIComponent(state)}`
