import { describe, expect, it } from 'vitest'
import { mod } from '../game/theory'
import { harmonize } from './arrange'
import { DRUM_NOTES } from './band'
import { CATALOG, trackScore } from './catalog'

/** What we may ship. Non-commercial and research-only licenses must never appear here. */
const ALLOWED = ['CC0-1.0', 'CC-BY-4.0', 'PD', 'Procedural']
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] }

describe('starter pack audit', () => {
  it('has 50 to 100 tracks with unique ids', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(50)
    expect(CATALOG.length).toBeLessThanOrEqual(100)
    expect(new Set(CATALOG.map((t) => t.id)).size).toBe(CATALOG.length)
  })

  it.each(CATALOG.map((t) => [t.id, t] as const))('%s has complete, allowed credits', (_, t) => {
    expect(ALLOWED).toContain(t.license)
    expect(t.attribution).toContain(t.tune.book)
    expect(t.attribution).toContain(t.groove.file)
    expect(t.attribution).not.toMatch(/@|undefined|null/)
    expect(new URL(t.sourceUrl).protocol).toBe('https:')
    // Printed early enough to be public domain in the US and wherever terms run life + 70.
    expect(t.tune.year).toBeLessThan(1929)
    expect(t.originCountryIso).toMatch(/^[A-Z]{2}$/)
    expect(t.title && t.composerOrTradition && t.regionLabel).toBeTruthy()
    expect(Math.abs(t.lat)).toBeLessThanOrEqual(90)
    expect(Math.abs(t.lng)).toBeLessThanOrEqual(180)
    expect(t.difficultyScore).toBeGreaterThan(0)
  })

  it('pairs each tune with a drum loop of the same feel, near its own tempo', () => {
    for (const { id, tune, groove, bpm } of CATALOG) {
      const feel = tune.meter === '3/4' ? 'triple' : tune.meter === '6/8' ? 'compound' : 'simple'
      expect(groove.feel, id).toBe(feel)
      // The slow 6/8 loop was played at 40, slower than any of these tunes wants to go.
      if (groove.id !== 'slow-six') expect(Math.abs(bpm / groove.bpm - 1), id).toBeLessThan(0.12)
      expect(groove.beats % tune.beatsPerBar, id).toBe(0)
    }
  })
})

describe('arrangements', () => {
  it.each(CATALOG.map((t) => [t.id, t] as const))('%s fits its loop, key and instruments', (_, t) => {
    for (const transpose of [-5, 0, 6]) {
      const score = trackScore(t, t.bpm, transpose)
      expect(score.lengthBeats).toBe(8 * t.tune.beatsPerBar)
      const tonic = mod(t.keyTonic + transpose, 12)
      // Same limits as scripts/trim_soundfont.mjs: outside them the band has no samples.
      const range = { bass: [26, 57], harmony: [43, 79], melody: [50, 90] }
      for (const e of score.events) {
        expect(e.beat).toBeGreaterThanOrEqual(0)
        expect(e.beat + e.durationBeats * 0.92).toBeLessThanOrEqual(score.lengthBeats)
        if (e.voice === 'drums') expect(DRUM_NOTES).toContain(e.midi[0])
        if (e.voice !== 'bass' && e.voice !== 'harmony' && e.voice !== 'melody') continue
        const [low, high] = range[e.voice]
        for (const midi of e.midi) {
          expect(midi).toBeGreaterThanOrEqual(low!)
          expect(midi).toBeLessThanOrEqual(high!)
          expect(SCALES[t.mode as 'major' | 'minor']).toContain(mod(midi - tonic, 12))
        }
      }
      for (const stem of ['drums', 'bass', 'harmony', 'melody']) {
        expect(score.events.some((e) => e.voice === stem)).toBe(true)
      }
    }
  })

  it('starts and ends at home, and leaves in between', () => {
    for (const { id, tune } of CATALOG) {
      const chords = harmonize(tune)
      expect(chords, id).toHaveLength(8)
      expect(chords.at(-1), id).toBe(1)
      expect(new Set(chords).size, id).toBeGreaterThan(1)
    }
  })
})
