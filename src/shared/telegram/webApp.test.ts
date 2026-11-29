import { afterEach, describe, expect, it, vi } from 'vitest'
import { initMiniApp, type TelegramWebApp } from './webApp'

const LAUNCH_HASH =
  '#tgWebAppData=query_id%3D1%26user%3D%257B%2522id%2522%253A1001%257D%26hash%3Dabc&tgWebAppVersion=8.0'

function fakeWebApp(initData: string): TelegramWebApp {
  return {
    initData,
    ready: vi.fn(),
    expand: vi.fn(),
    isVersionAtLeast: () => false,
  } as unknown as TelegramWebApp
}

describe('initMiniApp — initData не остаётся в адресе', () => {
  afterEach(() => {
    delete window.Telegram
    window.history.replaceState(null, '', '/')
  })

  it('в мини-аппе фрагмент #tgWebAppData убирается сразу, путь, параметры и history.state — на месте', () => {
    const state = { usr: null, key: 'abc', idx: 0 }
    window.history.replaceState(state, '', `/items/1?date=2026-12-12${LAUNCH_HASH}`)
    window.Telegram = { WebApp: fakeWebApp('query_id=1&hash=abc') }

    initMiniApp()

    expect(window.location.hash).toBe('')
    expect(window.location.pathname + window.location.search).toBe('/items/1?date=2026-12-12')
    expect(window.history.state).toEqual(state)
    expect(window.location.href).not.toMatch(/tgWebApp/)
  })

  it('на сайте (initData пустой) адрес не трогаем', () => {
    window.history.replaceState(null, '', '/rules#top')
    window.Telegram = { WebApp: fakeWebApp('') }
    initMiniApp()
    expect(window.location.hash).toBe('#top')
  })
})
