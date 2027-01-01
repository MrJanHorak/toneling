import { describe, expect, it } from 'vitest'
import { normalizeRoute } from './analytics'

describe('normalizeRoute', () => {
  it('normalizes empty and root hashes to /', () => {
    expect(normalizeRoute('')).toBe('/')
    expect(normalizeRoute('#')).toBe('/')
    expect(normalizeRoute('#/')).toBe('/')
  })

  it('keeps static top-level routes', () => {
    expect(normalizeRoute('#/daily')).toBe('/daily')
    expect(normalizeRoute('#/wardrobe')).toBe('/wardrobe')
    expect(normalizeRoute('#/community?tab=all')).toBe('/community')
  })

  it('strips dynamic challenge codes, handles, and lesson IDs', () => {
    expect(normalizeRoute('#/a/1.secret.abc.Quiz')).toBe('/a')
    expect(normalizeRoute('#/play/list123/2.custom')).toBe('/play')
    expect(normalizeRoute('#/creator/alice_music')).toBe('/creator')
    expect(normalizeRoute('#/remix/list123')).toBe('/remix')
    expect(normalizeRoute('#/original/list123')).toBe('/original')
    expect(normalizeRoute('#/collection/tok123')).toBe('/collection')
    expect(normalizeRoute('#/path/world_ear')).toBe('/path/lesson')
  })
})
