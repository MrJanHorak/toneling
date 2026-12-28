import { listeningQuiz } from './odd'
import { expect, it } from 'vitest'
import { encodeAssignment, assignmentPrompts, decodeAssignment } from './assignment'
import { bonus, bonusCutoff, selectBonus, starters } from './community'

it('offers valid sets and refreshes the bonus even when the theme repeats', () => {
  const days = Array.from({ length: 14 }, (_, i) => bonus('2026-12-' + (10 + i)))
  expect(new Set(days).size).toBe(14)
  for (const code of [...starters, ...days]) {
    expect(assignmentPrompts(decodeAssignment(code)!).length).toBeGreaterThan(0)
  }
})

it('extends memory melodies, offers a playable missing note and keeps eight beats', () => {
  const rounds = assignmentPrompts(decodeAssignment('1.test.smemoryx6-sgapx1-rpulsex1.')!)
  let previous: number[] = []
  for (const [i, p] of rounds.slice(0, 6).entries()) {
    if (p.skill !== 'sequence' || 'custom' in p) throw Error('Expected melody')
    expect(p.steps).toHaveLength(3 + i)
    expect(p.steps.slice(0, previous.length)).toEqual(previous)
    previous = p.steps
  }
  const gap = rounds[6]!
  if (gap.skill !== 'sequence' || 'custom' in gap) throw Error('Expected missing note')
  expect(gap.choices).toContain(gap.steps[gap.missing!])
  expect(rounds[7]).toMatchObject({ pulse: true, onsets: [0,1,2,3,4,5,6,7] })
})

it('changes one note at the same pitch center and grades all four triads', () => {
  const seen = new Set()
  for (let i = 0; i < 60; i++) {
    const tune = listeningQuiz(String(i), false)
    const [a, b] = tune.clips
    if (a?.kind !== 'tune' || b?.kind !== 'tune') throw Error('Expected melodies')
    expect(b.key).toEqual(a.key)
    expect(a.steps.flatMap((step, j) => step === b.steps[j] ? [] : [j])).toEqual([tune.quiz!.answer])
    const { answer, triad } = listeningQuiz(String(i), true).quiz!
    seen.add(answer)
    expect(triad!.map(note => note - triad![0]!)).toEqual([[0,4,7],[0,3,7],[0,3,6],[0,4,8]][answer])
  }
  expect(seen.size).toBe(4)
})

it('freezes the pool before the first local midnight and skips private or mic-only entries', () => {
  const day = '2026-12-28'
  expect(bonusCutoff(day).toISOString()).toBe('2026-12-27T10:00:00.000Z')
  const sing = encodeAssignment({ seed: 'test', title: 'Sing', parts: [
    { skill: 'sequence', level: 'custom', count: 1, custom: { kind: 'sing', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2] } },
  ] })
  const excluded = [{ code: starters[0]!, daily: false }, { code: sing, daily: true }]
  expect(selectBonus(day, excluded)).toBeUndefined()
  const pool = [...excluded, ...starters.slice(1, 3).map(code => ({ code, daily: true }))]
  expect(selectBonus(day, pool)).toBe(selectBonus(day, pool))
  expect(selectBonus(day, pool)).not.toBe(selectBonus('2026-12-29', pool))
  expect(excluded).not.toContain(selectBonus(day, pool))
})
