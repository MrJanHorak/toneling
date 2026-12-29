import { expect, it } from 'vitest'
import { assignmentPrompts, decodeAssignment } from './assignment'
import { defaultSave, replayChallenge, withAssignmentRound } from '../state/save'
import { readBackup } from '../state/backup'
import { parseWeeks, themes, weekly } from './weekly'

const day = '2027-01-03'
const week = weekly(day)

it('changes on Monday across the year and daylight saving boundaries', () => {
  expect(week.monday).toBe('2026-12-28')
  expect(week.sunday).toBe(day)
  expect(weekly(week.monday)).toEqual(week)
  expect(weekly('2027-01-04').code).not.toBe(week.code)
  expect(weekly('2027-03-14').monday).toBe('2027-03-08')
})

it('rotates six playable three-round sets with fresh seeds', () => {
  const sets = Array.from({ length: 7 }, (_, i) => weekly(new Date(Date.UTC(2026, 11, 28 + i * 7)).toISOString().slice(0, 10)))
  expect(new Set(sets.map(set => set.title)).size).toBe(themes.length)
  expect(new Set(sets.map(set => set.code)).size).toBe(7)
  for (const set of sets) {
    const item = decodeAssignment(set.code)!
    expect(assignmentPrompts(item)).toHaveLength(3)
    expect(assignmentPrompts(item)).toEqual(assignmentPrompts(item))
  }
})

it('credits only a complete current set once, regardless of points or replay', () => {
  let save = defaultSave()
  for (let i = 0; i < 2; i++) save = withAssignmentRound(save, week.code, 0, day)
  expect(save.weeks).toEqual([])
  const late = withAssignmentRound(save, week.code, 0, '2027-01-04')
  expect(late.weeks).toEqual([])
  save = withAssignmentRound(save, week.code, 0, day)
  expect(save.weeks).toEqual([week.monday])
  expect(save.streak.best).toBe(0)
  save = replayChallenge(save, week.code)
  for (let i = 0; i < 3; i++) save = replayChallenge(save, week.code, 100, day)
  expect(save.weeks).toEqual([week.monday])
  expect(readBackup(JSON.stringify(save))).toEqual(save)
})

it('migrates legacy saves and validates week history', () => {
  const { weeks, ...old } = defaultSave()
  expect(readBackup(JSON.stringify(old)).weeks).toEqual(weeks)
  expect(parseWeeks([day, null, week.monday, week.monday, '2026-02-30', 'bad'])).toEqual([week.monday])
  expect(() => readBackup(JSON.stringify({ ...old, weeks: [day] }))).toThrow()
})
