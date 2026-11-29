import { describe, expect, it } from 'vitest'
import { dropLegacyToken, tokenStore } from './token'

describe('tokenStore — токен только в памяти', () => {
  it('set/clear не пишут в localStorage', () => {
    tokenStore.set('t-1')
    expect(tokenStore.get()).toBe('t-1')
    expect(localStorage.length).toBe(0)
    tokenStore.clear()
    expect(tokenStore.get()).toBeNull()
  })

  it('dropLegacyToken стирает токен прошлых версий и не трогает остальное', () => {
    localStorage.setItem('nv_token', 'old-token')
    localStorage.setItem('nv_favorites', '[1]')
    dropLegacyToken()
    expect(localStorage.getItem('nv_token')).toBeNull()
    expect(localStorage.getItem('nv_favorites')).toBe('[1]')
  })
})
