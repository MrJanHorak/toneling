import { describe, expect, it } from 'vitest'
import { computeDifficulty } from './difficulty'
import { createRng } from './rng'
import {
  contourOf, fifthsPosition, keyAtPosition, noteName, signedFifths, stepLabel, stepToMidi,
} from './theory'

describe('theory', () => {
  it('round-trips wheel positions', () => {
    for (let p = 0; p < 12; p++) {
      expect(fifthsPosition(keyAtPosition(p, 'major'))).toBe(p)
      expect(fifthsPosition(keyAtPosition(p, 'minor'))).toBe(p)
    }
    expect(keyAtPosition(0, 'minor')).toEqual({ tonic: 9, mode: 'minor' })
  })

  it('signs fifths: positive means the guess is too sharp', () => {
    const c = { tonic: 0, mode: 'major' } as const
    expect(signedFifths({ tonic: 7, mode: 'major' }, c)).toBe(1)
    expect(signedFifths({ tonic: 5, mode: 'major' }, c)).toBe(-1)
  })

  it('spells scale notes with one letter each', () => {
    const spell = (tonic: number, mode: 'major' | 'minor') =>
      [1, 2, 3, 4, 5, 6, 7].map((s) => noteName(s, { tonic, mode })).join(' ')
    expect(spell(6, 'major')).toBe('F♯ G♯ A♯ B C♯ D♯ E♯')
    expect(spell(0, 'minor')).toBe('C D E♭ F G A♭ B♭')
    expect(spell(3, 'minor')).toBe('E♭ F G♭ A♭ B♭ C♭ D♭')
  })

  it('labels steps in every system and marks the octave', () => {
    const key = { tonic: 9, mode: 'minor' } as const
    expect(stepLabel(3, key, 'solfege')).toBe('me')
    expect(stepLabel(8, key, 'degrees')).toBe('1′')
    expect(stepLabel(5, key, 'names')).toBe('E')
  })

  it('maps steps to MIDI across octaves', () => {
    const c = { tonic: 0, mode: 'major' } as const
    expect([0, 1, 3, 8].map((s) => stepToMidi(s, c))).toEqual([59, 60, 64, 72])
    expect(contourOf([1, 3, 3, 0])).toEqual([1, 0, -1])
  })
})

describe('rng and difficulty', () => {
  it('is reproducible per seed', () => {
    const run = (seed: string) => Array.from({ length: 5 }, createRng(seed).next)
    expect(run('a')).toEqual(run('a'))
    expect(run('a')).not.toEqual(run('b'))
  })

  it('rises with every feature and stays within 0..100', () => {
    const base = { noteRangeSemitones: 7, chromaticism: 0, onsetsPerBeat: 1, bpm: 80 }
    const d = computeDifficulty(base)
    expect(computeDifficulty({ ...base, noteRangeSemitones: 19 })).toBeGreaterThan(d)
    expect(computeDifficulty({ ...base, chromaticism: 0.2 })).toBeGreaterThan(d)
    expect(computeDifficulty({ ...base, onsetsPerBeat: 3 })).toBeGreaterThan(d)
    expect(computeDifficulty({ ...base, bpm: 140 })).toBeGreaterThan(d)
    expect(
      computeDifficulty({ noteRangeSemitones: 99, chromaticism: 1, onsetsPerBeat: 9, bpm: 400 }),
    ).toBe(100)
  })
})
