import { expect, it } from 'vitest'
import { assignmentPrompts, decodeAssignment, encodeAssignment } from './assignment'
import { FIVE_COUNT, PIANO, dailyPuzzle, fiveScore, isFive, markFive, pitchName, pitchPuzzle, puzzleCode } from './pitchFive'

it('has 1200 distinct playable sequences, covering all 88 keys and a complete daily rotation', () => {
  const seen = new Set<string>()
  const days = new Set<number>()
  const keys = new Set<number>()
  for (let i = 0; i < FIVE_COUNT; i++) {
    const pitches = pitchPuzzle(i)
    seen.add(pitches.join())
    pitches.forEach(key => keys.add(key))
    expect(isFive(pitches)).toBe(true)
    const data = decodeAssignment(puzzleCode(i))!
    expect(assignmentPrompts(data)[0]).toMatchObject({ custom: 'five', pitches })
    days.add(dailyPuzzle(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)))
  }
  expect(days.size).toBe(1200)
  expect(seen.size).toBe(1200)
  expect(keys).toEqual(new Set(PIANO))
  expect([21, 60, 108].map(pitchName)).toEqual(['A0', 'C4', 'C8'])
})

it('distinguishes register and position, consuming each occurrence only once', () => {
  expect(markFive([60,62,64,65,67], [60,74,65,79,69])).toEqual(['exact','octave','move','both','miss'])
  expect(markFive([60,60,61,62,63], [72,60,60,60,60])).toEqual(['miss','exact','move','miss','miss'])
  expect(markFive([60,62,64,65,67], [60,60,60,60,60])).toEqual(['exact','miss','miss','miss','miss'])
  expect(markFive([60,62,64,65,67], [60,62,64,65,67])).toEqual(Array(5).fill('exact'))
})

it('round trips a custom puzzle with repeated keys and rejects invalid pitches', () => {
  const pitches = [21,108,61,61,55]
  const code = encodeAssignment({ title: 'Test', seed: 'abc',
    parts: [{ skill: 'sequence', level: 'custom', count: 1, custom: { kind: 'five', pitches } }] })
  expect(assignmentPrompts(decodeAssignment(code)!)[0]).toMatchObject({ custom: 'five', pitches })
  expect(fiveScore(pitches).events.map(note => note.midi[0])).toEqual(pitches)
  for (const number of [20,109,60.4,NaN]) expect(isFive([number,60,60,60,60])).toBe(false)
  expect(isFive(pitches.slice(1))).toBe(false)
})
