import { describe, expect, it } from 'vitest'
import { trackScore } from '../content/catalog'
import { mod } from './theory'
import { addTap, makeUnmaskPrompt, meterHint, meterPoints, stemPenalty, tapTempo } from './unmask'
import type { PulseFeel } from './unmask'

const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] }

describe('makeUnmaskPrompt', () => {
  it('is reproducible, stays near C on level 1 and really plays in the key it claims', () => {
    const tonics = new Set<number>()
    for (let i = 0; i < 200; i++) {
      const level = ([1, 2, 3] as const)[i % 3]!
      const p = makeUnmaskPrompt(`t${i}`, level)
      expect(makeUnmaskPrompt(`t${i}`, level)).toEqual(p)
      if (level === 3) tonics.add(p.key.tonic)
      if (level === 1) expect([0, 7, 5, 9, 4, 2]).toContain(p.key.tonic)
      expect(p.transpose).toBeGreaterThanOrEqual(-5)
      expect(p.transpose).toBeLessThanOrEqual(6)
      const melody = trackScore(p.track, p.bpm, p.transpose).events.filter((e) => e.voice === 'melody')
      for (const { midi } of melody) {
        expect(SCALES[p.key.mode]).toContain(mod(midi[0]! - p.key.tonic, 12))
      }
      expect(mod(melody.at(-1)!.midi[0]!, 12)).toBe(p.key.tonic)
    }
    expect(tonics.size).toBe(12)
  })
})

describe('scoring', () => {
  it('halves the meter on the second try and charges for harmony and melody only', () => {
    expect(meterPoints('triple', 'triple', 0)).toBe(1000)
    expect(meterPoints('triple', 'triple', 1)).toBe(500)
    expect(meterPoints('simple', 'triple', 0)).toBe(0)
    expect([1, 2, 3, 4].map((stems) => stemPenalty(1000, stems))).toEqual([1000, 1000, 900, 800])
  })

  it('hints at the right thing for every wrong meter', () => {
    const feels: PulseFeel[] = ['simple', 'triple', 'compound']
    for (const guess of feels) for (const truth of feels) {
      if (guess === truth) continue
      const aboutGrouping = guess !== 'compound' && truth !== 'compound'
      expect(meterHint(guess, truth).includes('count')).toBe(aboutGrouping)
    }
  })
})

describe('tapTempo', () => {
  it('needs four taps and shrugs off one bad one', () => {
    expect(tapTempo([0, 0.6, 1.2])).toBeNull()
    expect(tapTempo([0, 0.6, 1.2, 1.8])).toBe(100)
    expect(tapTempo([0, 0.6, 1.2, 1.95, 2.4, 3])).toBe(100)
  })
  it('starts over after a pause', () => {
    expect(addTap([1, 1.5, 2], 2.5)).toEqual([1, 1.5, 2, 2.5])
    expect(addTap([1, 1.5, 2], 6)).toEqual([6])
  })
})
