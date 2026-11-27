import { getMiniApp } from './webApp'

// Если Telegram так и не позвал колбэк — не держим публикацию дольше этого.
const WAIT_MS = 15_000

let asked: Promise<boolean> | null = null

// requestWriteAccess — в мини-аппе один раз за сеанс просит разрешить боту писать (ответ модерации и т. п.).
// Вне Telegram, в старых клиентах и при отказе — false; ошибкой не бывает: это не повод не публиковать.
export function requestWriteAccess(): Promise<boolean> {
  const app = getMiniApp()
  if (!app?.requestWriteAccess || !app.isVersionAtLeast('6.9')) return Promise.resolve(false)
  const request = app.requestWriteAccess.bind(app)
  asked ??= new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), WAIT_MS)
    try {
      request((granted) => {
        clearTimeout(timer)
        resolve(granted)
      })
    } catch {
      clearTimeout(timer)
      resolve(false)
    }
  })
  return asked
}
