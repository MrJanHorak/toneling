import { describe, expect, it } from 'vitest'
import { ATLAS } from '../content/atlas'
import { ATLAS_TRIES, clues, formatKm, judgePin, makeAtlasPrompt, warmth } from './atlas'
import { ISO_CODES, bearing, countryAt, distanceToCountry, pinFor, shareBorder, windOf } from './geo'
import type { LngLat } from './geo'

const PARIS: LngLat = [2.35, 48.86]
const TOKYO: LngLat = [139.3, 36]

describe('countries', () => {
  it('are keyed by ISO alpha-2 codes, each once', () => {
    expect(ISO_CODES.length).toBe(175)
    expect(new Set(ISO_CODES).size).toBe(ISO_CODES.length)
    for (const iso of ISO_CODES) expect(iso).toMatch(/^[A-Z]{2}$/)
  })
  it('are found by point, and the sea is nobody’s', () => {
    expect(countryAt(PARIS)).toBe('FR')
    expect(countryAt([-51.9, -14.2])).toBe('BR')
    expect(countryAt([-30, 30])).toBeNull()
  })
  it('know their neighbors', () => {
    expect(shareBorder('FR', 'ES')).toBe(true)
    expect(shareBorder('ES', 'FR')).toBe(true)
    expect(shareBorder('GB', 'IE')).toBe(true)
    expect(shareBorder('FR', 'PL')).toBe(false)
  })
  it('all have a pin inside them', () => {
    for (const iso of ISO_CODES) expect(countryAt(pinFor(iso)), iso).toBe(iso)
  })
  it('contain every atlas tune, or nearly so on this coarse map', () => {
    for (const t of ATLAS) {
      expect(distanceToCountry([t.lng, t.lat], t.originCountryIso).km, t.id).toBeLessThan(60)
    }
  })
})

describe('distance and direction', () => {
  it('measures to the closest border, not the middle', () => {
    expect(distanceToCountry(PARIS, 'FR').km).toBe(0)
    const toGermany = distanceToCountry(PARIS, 'DE').km
    expect(toGermany).toBeGreaterThan(250)
    expect(toGermany).toBeLessThan(400)
  })
  it('gives the direction as it looks on the map', () => {
    expect(windOf(bearing([0, 0], [0, 10]))).toBe('north')
    expect(windOf(bearing([0, 0], [10, 0]))).toBe('east')
    expect(windOf(bearing(PARIS, TOKYO))).toBe('east')
    expect(windOf(bearing([170, 0], [-170, 0]))).toBe('east') // across the date line
    expect(windOf(bearing([0, 0], [-1, 10]))).toBe('north')
  })
})

describe('judgePin', () => {
  it('gives full marks anywhere in the country, less 10% per earlier try', () => {
    expect(judgePin([100, 62], 'RU', 0)).toMatchObject({ km: 0, solved: true, points: 1000, borders: false })
    expect(judgePin([100, 62], 'RU', 3).points).toBe(700)
  })
  it('flags neighbors and points towards the answer', () => {
    const pin = judgePin([-4, 40], 'FR', 0)
    expect(pin).toMatchObject({ iso: 'ES', borders: true, solved: false, wind: 'northeast' })
    expect(pin.points).toBeGreaterThan(650)
    expect(judgePin([-30, 30], 'FR', 0)).toMatchObject({ iso: null, borders: false, solved: false })
  })
  it('scores less the further away the pin is', () => {
    const points = ([[10, 51], [30, 50], [80, 22], [134, -25]] as LngLat[]).map((p) => judgePin(p, 'FR', 0).points)
    expect(points).toEqual([...points].sort((a, b) => b - a))
  })
})

describe('feedback', () => {
  it('runs from boiling to freezing', () => {
    expect(warmth(100)).toEqual({ steps: 0, label: 'Boiling' })
    expect(warmth(3000).label).toBe('Cool')
    expect(warmth(19000)).toEqual({ steps: 6, label: 'Freezing' })
  })
  it('rounds distances', () => {
    expect([3, 47, 423, 8412].map(formatKm)).toEqual(['10 km', '50 km', '400 km', '8,400 km'])
  })
  it('has one clue for every wrong pin but the last', () => {
    expect(clues(makeAtlasPrompt('x'))).toHaveLength(ATLAS_TRIES - 1)
  })
  it('repeats a prompt from its seed and reaches the whole atlas', () => {
    expect(makeAtlasPrompt('a').track.id).toBe(makeAtlasPrompt('a').track.id)
    const seen = new Set(Array.from({ length: ATLAS.length * 12 }, (_, i) => makeAtlasPrompt(`s${i}`).track.id))
    expect(seen.size).toBe(ATLAS.length)
  })
})
