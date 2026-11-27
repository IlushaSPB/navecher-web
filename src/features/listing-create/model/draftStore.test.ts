import { describe, expect, it } from 'vitest'
import { DRAFT_VERSION, parseDraft } from './draftParse'
import { createDraftStore } from './draftStore'
import { EMPTY_FIELDS } from './types'

const KEY = 'test_listing_draft'

describe('черновик «Разместить» в localStorage', () => {
  it('поля и загруженные фото переживают перезагрузку, загрузки в процессе — нет', () => {
    const store = createDraftStore(KEY)
    store.setField('title', 'Атласное платье')
    store.setField('measurements', { ...EMPTY_FIELDS.measurements, bust: '86' })
    store.addPhoto('a')
    store.resolvePhoto('a', { id: 'up_a', url: '/api/uploads/up_a' })
    store.addPhoto('b') // ещё грузится
    store.addPhoto('c')
    store.resolvePhoto('c', { id: 'up_c', url: '/api/uploads/up_c' })
    store.makeCover('c')

    const restored = createDraftStore(KEY).getSnapshot()
    expect(restored.fields).toMatchObject({ title: 'Атласное платье', measurements: { bust: '86', waist: '' } })
    expect(restored.photos).toEqual([
      { key: 'c', id: 'up_c', url: '/api/uploads/up_c', status: 'done' },
      { key: 'a', id: 'up_a', url: '/api/uploads/up_a', status: 'done' },
    ])
  })

  it('устаревшее фото выбрасывается и считается; clear стирает черновик из хранилища', () => {
    const store = createDraftStore(KEY)
    store.addPhoto('a')
    store.resolvePhoto('a', { id: 'up_a', url: '/api/uploads/up_a' })
    store.dropExpired('a')
    expect(store.getSnapshot().photos).toEqual([])
    expect(store.droppedCount()).toBe(1)

    store.setField('metro', 'Сокол')
    store.clear()
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(createDraftStore(KEY).getSnapshot().fields).toEqual(EMPTY_FIELDS)
  })

  it('битый, чужой или другой версии черновик — пустой', () => {
    expect(parseDraft('{oops')).toEqual({ photos: [], fields: EMPTY_FIELDS })
    expect(parseDraft('[1,2]').photos).toEqual([])
    expect(parseDraft(JSON.stringify({ photos: [], fields: { title: 'T' } })).fields).toEqual(EMPTY_FIELDS)
    expect(parseDraft(JSON.stringify({ v: DRAFT_VERSION + 1, fields: { title: 'T' } })).fields).toEqual(EMPTY_FIELDS)
    expect(parseDraft(JSON.stringify({ v: DRAFT_VERSION, photos: [{ key: 'x' }], fields: { title: 'T' } }))).toEqual({
      photos: [],
      fields: { ...EMPTY_FIELDS, title: 'T' },
    })
  })

  it('поля чужого типа заменяются пустыми — форма не падает', () => {
    const raw = JSON.stringify({
      v: DRAFT_VERSION,
      fields: {
        title: 42,
        size: 'XXL',
        color: 7,
        condition: 'like_new',
        priceRetail: 30000,
        rentOwn: '5 000',
        rentPercent: '15',
        depositPercent: 50,
        measurements: { bust: 86, waist: '64', hips: null },
        metro: 'Сокол',
      },
    })
    expect(parseDraft(raw).fields).toEqual({
      ...EMPTY_FIELDS,
      metro: 'Сокол',
      depositPercent: 50,
      measurements: { ...EMPTY_FIELDS.measurements, waist: '64' },
    })
  })

  it('finish стирает черновик и помнит итог; expireAll убирает все фото, поля остаются', () => {
    const store = createDraftStore(KEY)
    store.setField('title', 'Платье')
    store.addPhoto('a')
    store.resolvePhoto('a', { id: 'up_a', url: '/api/uploads/up_a' })
    store.expireAll()
    expect(store.getSnapshot()).toMatchObject({ photos: [], fields: { title: 'Платье' } })
    expect(store.droppedCount()).toBe(1)

    store.finish({ id: 7, status: 'active' })
    expect(store.getSnapshot().fields).toEqual(EMPTY_FIELDS)
    expect(store.getPublished()).toEqual({ id: 7, status: 'active' })
    expect(localStorage.getItem(KEY)).toBeNull()
    store.dismissPublished()
    expect(store.getPublished()).toBeNull()
  })
})
