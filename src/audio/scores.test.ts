import { describe, expect, it } from 'vitest'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from '../game/prompts'
import { COUNT_IN, calibrationScore, keyScore, pulseScore, rhythmScore, sequenceScore } from './scores'
import type { Score } from './types'

const PPQ = 192 // Tone.Transport's default resolution
const seeds = Array.from({ length: 60 }, (_, i) => `s${i}`)

const onExactTicks = (score: Score) =>
  score.events.every(({ beat }) => Math.abs(beat * PPQ - Math.round(beat * PPQ)) < 1e-6)

describe('scores', () => {
  it('place every onset on a whole Transport tick, so rounding adds no timing error', () => {
    for (const s of seeds) {
      expect(onExactTicks(keyScore(makeKeyPrompt(s, 3), true))).toBe(true)
      expect(onExactTicks(rhythmScore(makeRhythmPrompt(s, 3), { withPattern: true }))).toBe(true)
      expect(onExactTicks(sequenceScore(makeSequencePrompt(s, 3)))).toBe(true)
    }
    expect(onExactTicks(calibrationScore())).toBe(true)
    expect(onExactTicks(pulseScore(150))).toBe(true)
  })

  it('stay in a range phone speakers can reproduce', () => {
    for (const s of seeds) {
      const p = makeKeyPrompt(s, 3)
      for (const e of keyScore(p, true).events) {
        for (const m of e.midi) {
          expect(m).toBeGreaterThanOrEqual(e.voice === 'bass' ? 43 : 53)
          expect(m).toBeLessThanOrEqual(84)
        }
      }
    }
  })

  it('counts in four beats before the pattern', () => {
    const p = makeRhythmPrompt('x', 1, 'simple')
    const score = rhythmScore(p, { withPattern: true })
    expect(score.events.filter((e) => e.voice === 'drums')[0]!.beat).toBe(COUNT_IN)
    expect(rhythmScore(p, { withPattern: false }).events.some((e) => e.voice === 'drums')).toBe(false)
  })

  it('skeleton keeps only strong-beat notes at their original times', () => {
    const p = makeSequencePrompt('x', 3)
    const melody = (s: Score) => s.events.filter((e) => e.voice === 'melody')
    const full = melody(sequenceScore(p))
    expect(melody(sequenceScore(p, { skeleton: true }))).toEqual(full.filter((_, i) => p.strong[i]))
  })
})
