import { describe, expect, it } from 'vitest'
import { pageUrl } from './metrics'

describe('pageUrl — адрес для Метрики', () => {
  it('без фрагмента: initData из #tgWebAppData в Метрику не уходит', () => {
    const url = new URL('https://navecher.ru/items/1?date=2026-12-12#tgWebAppData=user%3D1001%26hash%3Dabc')
    expect(pageUrl(url)).toBe('https://navecher.ru/items/1?date=2026-12-12')
  })
})
