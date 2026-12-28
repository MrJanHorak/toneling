import { decodeAssignment, encodeAssignment } from './assignment'
import { expect, it } from 'vitest'
import { customPrompt, tappedBeats, validCustom } from './customMusic'
import { oddScore } from '../audio/scores'

it('anchors, rounds and deduplicates taps without spilling beyond the measure', () => {
  expect(tappedBeats([10, 10.12, 10.13, 10.76, 12], 120, 4)).toEqual([3, 4, 0, 0])
  expect(tappedBeats([1, 8.74], 60, 8)).toEqual([1, 0, 0, 0, 0, 0, 0, 8])
})

it('supports a silent beat and a changed hit in the second measure', () => {
  const beats = [1, 0, 1, 1, 1, 0, 0, 8]
  const base = { beats, bpm: 120 }
  expect(customPrompt({ ...base, kind: 'rhythm' }, 'a')).toMatchObject({ pattern: { bars: 2 }, onsets: [0, 2, 3, 4, 7.75] })
  expect(customPrompt({ ...base, kind: 'tempo' }, 'a')).toMatchObject({ rhythm: { pattern: { bars: 2 } } })
  const odd = { ...base, kind: 'odd-rhythm' as const, changedBeat: 7, changedMask: 1 }
  expect(validCustom(odd)).toBe(true)
  expect(validCustom({ ...odd, changedBeat: 8 })).toBe(false)
  expect(validCustom({ ...odd, beats: beats.slice(0, 6) })).toBe(false)
  const prompt = customPrompt(odd, 'b')
  if (prompt.skill !== 'odd') throw Error('Expected odd rhythm')
  expect(oddScore(prompt, prompt.odd).events.at(-1)?.beat).toBe(7)
})

it('round-trips all 24 keys and preserves gaps, dotted notes and the original melody defaults', () => {
  const notes = Array.from({ length: 16 }, (_, i) => i % 8 + 1)
  const base = { notes, lengths: notes.map(() => 1.5), bpm: 80 }
  const rests = notes.slice(1).map(() => 0.5)
  for (let scale = 0; scale < 24; scale++) {
    const custom = { ...base, kind: 'melody' as const, scale, rests }
    const code = encodeAssignment({ seed: 'editor', title: 'Test', parts: [{ skill: 'sequence', level: 'custom', count: 1, custom }] })
    expect(decodeAssignment(code)?.parts[0]?.custom).toEqual(custom)
    const prompt = customPrompt(custom, 'a')
    if (prompt.skill !== 'sequence' || 'custom' in prompt) throw Error('Expected melody')
    expect(prompt.key).toEqual({ tonic: scale % 12, mode: scale < 12 ? 'major' : 'minor' })
    expect(prompt.melody.at(-1)).toMatchObject({ beat: 30, durationBeats: 1.5 })
  }
  const plain = { ...base, kind: 'melody' as const }
  expect(customPrompt(plain, 'a')).toMatchObject({ key: { tonic: 0, mode: 'major' } })
  expect(validCustom({ ...plain, scale: 24 })).toBe(false)
  expect(validCustom({ ...plain, rests: [0] })).toBe(false)
  expect(validCustom({ ...plain, rests: rests.with(0, -1) })).toBe(false)
  expect(validCustom({ ...plain, notes: [...notes, 1], lengths: [...base.lengths, 1] })).toBe(false)
  const odd = customPrompt({ ...base, rests, scale: 14, kind: 'odd-melody', changedNote: 15, changedStep: 1 }, 'a')
  if (odd.skill !== 'odd') throw Error('Expected odd melody')
  for (let i = 0; i < 5; i++) {
    expect(oddScore(odd, i).events.at(-1)?.beat).toBe(30)
    expect(oddScore(odd, i).lengthBeats).toBe(32)
  }
})
