import { describe, expect, it } from 'vitest'
import { parseAbc } from './abc'
import { barCount, harmonize } from './arrange'
import { ATLAS, atlasScore } from './atlas'
import { DRUM_NOTES } from './band'

describe('parseAbc', () => {
  const plain = { fifths: 0, unitsPerBeat: 2, beatsPerBar: 2 }
  it('reads octaves, lengths, rests, dotted pairs and accidentals', () => {
    expect(parseAbc("C,cc'z|A>B^G2", plain)).toEqual([
      [48, 96], [72, 96], [84, 96], [null, 96], [69, 144], [71, 48], [68, 192],
    ])
  })
  it('applies the key signature unless a note overrides it', () => {
    expect(parseAbc('FCB=F', { ...plain, fifths: 2 }).map(([m]) => m)).toEqual([66, 61, 71, 65])
    expect(parseAbc('BEAF', { ...plain, fifths: -2 }).map(([m]) => m)).toEqual([70, 63, 69, 65])
  })
  it('rejects bars of the wrong length and unknown signs', () => {
    expect(() => parseAbc('CDE', plain)).toThrow('Bar 1')
    expect(() => parseAbc('CDEF|CD?EF', plain)).toThrow('Bar 2')
  })
})

describe('atlas audit', () => {
  it('has unique ids and at least 15 countries', () => {
    expect(new Set(ATLAS.map((t) => t.id)).size).toBe(ATLAS.length)
    expect(new Set(ATLAS.map((t) => t.originCountryIso)).size).toBeGreaterThanOrEqual(15)
  })

  it.each(ATLAS.map((t) => [t.id, t] as const))('%s is playable and credited', (_, t) => {
    expect(['PD', 'CC0-1.0']).toContain(t.license)
    expect(t.originCountryIso).toMatch(/^[A-Z]{2}$/)
    expect(t.attribution && t.genre && t.story && t.composerOrTradition).toBeTruthy()
    const score = atlasScore(t)
    expect(score.lengthBeats).toBe(barCount(t.tune) * t.tune.beatsPerBar)
    const range = { bass: [26, 57], harmony: [43, 79], melody: [50, 90] }
    for (const e of score.events) {
      expect(e.beat + e.durationBeats * 0.92).toBeLessThanOrEqual(score.lengthBeats)
      if (e.voice === 'drums') expect(DRUM_NOTES).toContain(e.midi[0])
      if (e.voice !== 'bass' && e.voice !== 'harmony' && e.voice !== 'melody') continue
      const [low, high] = range[e.voice]
      for (const midi of e.midi) {
        expect(midi).toBeGreaterThanOrEqual(low!)
        expect(midi).toBeLessThanOrEqual(high!)
      }
    }
    if (t.chords) expect(t.chords).toHaveLength(barCount(t.tune))
    else expect(harmonize(t.tune).at(-1)).toBe(1)
  })

  it('never names the country in the first clue', () => {
    const names = new Intl.DisplayNames('en', { type: 'region' })
    for (const t of ATLAS) {
      for (const word of [names.of(t.originCountryIso)!, t.regionLabel]) {
        expect(t.genre.toLowerCase(), t.id).not.toContain(word.toLowerCase())
      }
    }
  })
})
