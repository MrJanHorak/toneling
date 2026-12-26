import { describe, expect, it } from 'vitest'
import { dailyPrompts, daysBetween, localDay } from './daily'
import { keyHint, signatureText } from './feedback'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from './prompts'
import type { SequenceTier } from './prompts'
import { cellId, syllable, tapsInPattern } from './rhythm'
import { degreeOf, fifthsPosition } from './theory'

const seeds = Array.from({ length: 300 }, (_, i) => `seed-${i}`)

describe('key prompts', () => {
  it('always pin down one key and end at home', () => {
    for (const seed of seeds) {
      const p = makeKeyPrompt(seed, 3)
      const degrees = p.melody.map((n) => degreeOf(n.step))
      expect(degrees).toEqual(expect.arrayContaining(p.key.mode === 'major' ? [4, 7] : [2, 6]))
      expect(p.melody.at(-1)!.step).toBe(1)
      expect([1, 3, 5]).toContain(p.melody[0]!.step)
    }
  })

  it('covers all 24 keys at level 3 and stays near C at level 1', () => {
    const all = new Set(seeds.map((s) => JSON.stringify(makeKeyPrompt(s, 3).key)))
    expect(all.size).toBe(24)
    for (const s of seeds) expect([11, 0, 1]).toContain(fifthsPosition(makeKeyPrompt(s, 1).key))
  })
})

describe('rhythm prompts', () => {
  it('are strictly increasing, start on beat 1 and fit their bars', () => {
    for (const seed of seeds) {
      for (const level of [1, 2, 3] as const) {
        const p = makeRhythmPrompt(seed, level)
        expect(p.onsets[0]).toBe(0)
        expect(p.onsets.length).toBeGreaterThan(1)
        for (let i = 1; i < p.onsets.length; i++) {
          expect(p.onsets[i]!).toBeGreaterThan(p.onsets[i - 1]!)
        }
        expect(p.pattern.cells).toHaveLength(p.pattern.bars * (p.pattern.feel === 'simple' ? 4 : 2))
        // Below about 100 ms between taps nobody can play it with one finger.
        expect(p.minIoiMs).toBeGreaterThan(100)
      }
    }
  })
})

describe('sequence prompts', () => {
  it('respect each tier', () => {
    for (const seed of seeds) {
      for (const tier of [0, 1, 2, 3] as SequenceTier[]) {
        const p = makeSequencePrompt(seed, tier)
        expect(p.steps.length).toBeGreaterThanOrEqual(3)
        expect(p.steps.length).toBeLessThanOrEqual(6)
        for (const s of p.steps) expect(p.choices).toContain(s)
        expect(p.contour).toHaveLength(p.steps.length - 1)
        const kept = p.strong.filter(Boolean).length
        expect(kept).toBeGreaterThanOrEqual(2)
        expect(kept).toBeLessThan(p.steps.length)
      }
    }
  })
})

describe('daily', () => {
  it('is identical for the same day and different across days', () => {
    expect(dailyPrompts('2026-12-26')).toEqual(dailyPrompts('2026-12-26'))
    expect(dailyPrompts('2026-12-26')).not.toEqual(dailyPrompts('2026-12-27'))
    expect(dailyPrompts('2026-12-26')).toHaveLength(5)
  })

  it('counts calendar days', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
})

describe('syllables', () => {
  const row = (system: 'takadimi' | 'counting' | 'gordon', feel: 'simple' | 'compound', beat = 0) =>
    Array.from({ length: feel === 'simple' ? 4 : 6 }, (_, s) => syllable(system, feel, beat, s)).join(' ')

  it('match the published systems', () => {
    expect(row('takadimi', 'simple')).toBe('ta ka di mi')
    expect(row('takadimi', 'compound')).toBe('ta va ki di da ma')
    expect(row('counting', 'simple', 5)).toBe('2 e & a')
    expect(row('counting', 'compound', 1)).toBe('4 & 5 & 6 &')
    expect(row('gordon', 'simple')).toBe('du ta de ta')
    expect(row('gordon', 'compound')).toBe('du ta da ta di ta')
    expect(cellId('compound', [0, 2, 4])).toBe('6/8 ta-ki-da')
  })
})

describe('tapsInPattern', () => {
  it('drops count-in and closing-downbeat taps after latency correction', () => {
    const options = { latencyMs: 100, beatMs: 600, beats: 4, lastOnsetMs: 1800, missMs: 125 }
    expect(tapsInPattern([-500, 90, 700, 1910, 2500], options)).toEqual([90, 700, 1910])
  })
  it('keeps a late tap on the very last slot', () => {
    const options = { latencyMs: 0, beatMs: 600, beats: 4, lastOnsetMs: 2250, missMs: 67 }
    expect(tapsInPattern([2310, 2400], options)).toEqual([2310])
  })
})

describe('key hints', () => {
  const C = { tonic: 0, mode: 'major' } as const
  it('point the right way without naming the answer', () => {
    expect(keyHint({ tonic: 7, mode: 'major' }, C)).toMatchObject({
      headline: '1 fifth sharp', warmth: 'Hot', advice: 'Move 1 step counter-clockwise.',
    })
    expect(keyHint({ tonic: 10, mode: 'major' }, C)).toMatchObject({
      headline: '2 fifths flat', advice: 'Move 2 steps clockwise.',
    })
    expect(keyHint(C, { tonic: 9, mode: 'minor' }).headline).toBe('Relative minor!')
    expect(keyHint({ tonic: 0, mode: 'minor' }, C).headline).toBe('Right tonic, wrong mode!')
    expect(keyHint({ tonic: 6, mode: 'major' }, C).warmth).toBe('Freezing')
  })

  it('describes signatures', () => {
    expect(signatureText(C)).toBe('no sharps or flats')
    expect(signatureText({ tonic: 5, mode: 'major' })).toBe('1 flat')
    expect(signatureText({ tonic: 11, mode: 'minor' })).toBe('2 sharps')
  })
})
