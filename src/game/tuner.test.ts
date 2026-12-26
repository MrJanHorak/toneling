import { describe, expect, it } from 'vitest'
import { TUNER, centsText, inTune, makeTunerPrompt, scoreTuning, tuningHint } from './tuner'
import type { TunerLevel } from './tuner'

const LEVELS = [1, 2, 3] as const
const prompts = (level: TunerLevel) => Array.from({ length: 200 }, (_, i) => makeTunerPrompt(`t${i}`, level))

describe('Pitch-Shift Tuner', () => {
  it.each(LEVELS)('level %i is solvable, goes both ways and is repeatable', (level) => {
    const all = prompts(level)
    const { offset: [low, high], reach } = TUNER[level]
    for (const p of all) {
      expect(Math.abs(p.offset)).toBeGreaterThanOrEqual(low)
      expect(Math.abs(p.offset)).toBeLessThanOrEqual(high)
      expect(reach).toBeGreaterThan(Math.abs(p.offset))
      if (level === 2) expect([p.track.band.melody, p.track.band.harmony]).not.toContain('piano')
      if (level !== 3) expect(p.track.backing).not.toBe('none')
    }
    expect(all.some((p) => p.offset > 0) && all.some((p) => p.offset < 0)).toBe(true)
    expect(new Set(all.map((p) => p.track.id)).size).toBeGreaterThan(10)
    expect(makeTunerPrompt('same', level)).toEqual(makeTunerPrompt('same', level))
  })

  it.each(LEVELS)('level %i pays for closeness, and little for doing nothing', (level) => {
    const { tolerance, offset: [low] } = TUNER[level]
    expect(scoreTuning(0, level)).toBe(1000)
    expect(scoreTuning(-tolerance, level)).toBe(1000)
    expect(inTune(tolerance + 1, level)).toBe(false)
    expect(scoreTuning(tolerance + 1, level)).toBeLessThan(1000)
    expect(scoreTuning(30, level)).toBe(scoreTuning(-30, level))
    expect(scoreTuning(low, level)).toBeLessThan(500)
  })

  it('says which way to slide, and how far off it sounds', () => {
    expect(tuningHint(100, 1).advice).toBe('It sounds too high by about a semitone. Slide it down.')
    expect(tuningHint(-40, 2).headline).toBe('Still too low')
    expect(tuningHint(-310, 1).advice).toContain('about 3 semitones')
    for (const level of LEVELS) {
      expect(tuningHint(TUNER[level].tolerance + 1, level).steps).toBe(1)
      expect(tuningHint(TUNER[level].reach * 1.8, level).steps).toBe(6)
    }
    expect([0, 1, -7].map(centsText)).toEqual(['exactly in tune', '1 cent too high', '7 cents too low'])
  })
})
