import { describe, expect, it } from 'vitest'
import { defaultSave } from '../state/save'
import { canFocus, levelsFor, makePrompt } from './make'
import type { Levels } from './make'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from './prompts'
import type { KeyPrompt, RhythmPrompt, SequencePrompt } from './prompts'
import { cellId, testedCells } from './rhythm'
import { scoreRhythmTaps } from './scoring'
import { intervalBetween, intervalName, keyName } from './theory'

const { settings } = defaultSave()
const seeds = Array.from({ length: 60 }, (_, i) => `t${i}`)
const at = (n: 1 | 2 | 3): Levels => ({ ...settings, keyLevel: n, rhythmLevel: n, sequenceTier: n })

const cellsOf = (p: RhythmPrompt) => p.pattern.cells.filter((c) => c.length > 0).map((c) => cellId(p.pattern.feel, c))
const intervalsOf = (p: SequencePrompt) => p.steps.slice(1).map((s, i) => intervalBetween(p.steps[i]!, s, p.key.mode))

describe('weak-spot rounds', () => {
  it('names intervals', () => {
    expect([4, -3, 12, 0, -6].map(intervalName)).toEqual([
      'major 3rd up', 'minor 3rd down', 'octave up', 'repeated note', 'tritone down',
    ])
  })

  it.each([1, 2, 3] as const)('can bring back everything level %i tests', (level) => {
    const keys = new Set(seeds.map((s) => keyName(makeKeyPrompt(s, level).key)))
    const cells = new Set(seeds.flatMap((s) => cellsOf(makeRhythmPrompt(s, level))))
    const intervals = new Set(seeds.flatMap((s) => intervalsOf(makeSequencePrompt(s, level))))
    intervals.delete('repeated note')
    for (const seed of seeds.slice(0, 5)) {
      for (const id of keys) {
        expect(canFocus('key', id, at(level))).toBe(true)
        expect(keyName((makePrompt('key', at(level), seed, id) as KeyPrompt).key)).toBe(id)
      }
      for (const id of cells) {
        expect(canFocus('subdivision', id, at(level))).toBe(true)
        const p = makePrompt('rhythm', at(level), seed, id) as RhythmPrompt
        expect(cellsOf(p)).toContain(id)
        expect(p.onsets[0]).toBeLessThan(1)
      }
      for (const id of intervals) {
        expect(canFocus('interval', id, at(level))).toBe(true)
        expect(intervalsOf(makePrompt('sequence', at(level), seed, id) as SequencePrompt)).toContain(id)
      }
    }
  })

  it('ignores a weak spot the level cannot contain, and says so', () => {
    for (const id of ['F♯ major', 'no such key']) {
      const p = makeKeyPrompt('x', 1, id)
      expect(p).toEqual(makeKeyPrompt('x', 1))
      expect(p.focus).toBeUndefined()
    }
    expect(canFocus('subdivision', '6/8 ta-ki-da', { ...at(1), meter: 'simple' })).toBe(false)
    expect(canFocus('interval', 'major 3rd up', { ...settings, sequenceTier: 0 })).toBe(false)
  })

  it('counts a beat as missed for wrong, absent and extra taps', () => {
    const pattern = { feel: 'simple' as const, bars: 1 as const, cells: [[0], [0, 2], [], [0]] }
    const missed = (taps: number[]) =>
      testedCells(pattern, scoreRhythmTaps([0, 600, 900, 1800], taps, 0, 300), 600).map((t) => t.missed)
    expect(missed([0, 600, 900, 1800])).toEqual([false, false, false])
    expect(missed([0, 600, 1800])).toEqual([false, true, false])
    expect(missed([0, 300, 600, 900, 1800])).toEqual([true, false, false])
    expect(missed([0, 600, 900, 1300, 1800])).toEqual([false, false, false]) // in the rest
  })

  it('finds the gentlest level for a comeback', () => {
    expect(levelsFor('key', 'A major', settings)!.keyLevel).toBe(2)
    expect(levelsFor('subdivision', '4/4 ta-mi', settings)!.rhythmLevel).toBe(3)
    expect(levelsFor('interval', 'minor 2nd up', settings)!.sequenceTier).toBe(2)
    expect(levelsFor('key', 'H major', settings)).toBeNull()
  })
})
