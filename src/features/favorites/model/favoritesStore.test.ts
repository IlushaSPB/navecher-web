import { describe, expect, it } from 'vitest'
import { adoptGuestFavorites, clearFavorites, favoritesFor, favoritesKey } from './favoritesStore'

describe('избранное — своё у каждого пользователя', () => {
  it('у двух аккаунтов на одном устройстве — разные ключи и списки', () => {
    favoritesFor(11).toggle(5)
    favoritesFor(12).toggle(7)
    expect([...favoritesFor(11).getSnapshot()]).toEqual([5])
    expect([...favoritesFor(12).getSnapshot()]).toEqual([7])
    expect(localStorage.getItem(favoritesKey(11))).toBe('[5]')
    expect(localStorage.getItem(favoritesKey(12))).toBe('[7]')
    expect(favoritesFor(null).getSnapshot().size).toBe(0)
  })

  it('выход стирает избранное этого пользователя, чужое остаётся', () => {
    favoritesFor(21).toggle(1)
    favoritesFor(22).toggle(2)
    clearFavorites(21)
    expect(favoritesFor(21).getSnapshot().size).toBe(0)
    expect(localStorage.getItem(favoritesKey(21))).toBeNull()
    expect(localStorage.getItem(favoritesKey(22))).toBe('[2]')
  })

  it('сердечки до входа переходят в аккаунт, гостевой список пустеет', () => {
    favoritesFor(31).toggle(3)
    favoritesFor(null).toggle(4)
    favoritesFor(null).toggle(3)
    adoptGuestFavorites(31)
    expect([...favoritesFor(31).getSnapshot()].sort()).toEqual([3, 4])
    expect(favoritesFor(null).getSnapshot().size).toBe(0)
    expect(localStorage.getItem(favoritesKey(null))).toBeNull()
  })
})
