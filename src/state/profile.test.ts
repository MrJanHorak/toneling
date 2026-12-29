import { expect, it } from 'vitest'
import { readBackup } from './backup'
import { basicStyle, earnedStyle, portraitOf, readPortrait } from './profile'
import { defaultSave, parseSave } from './save'
import { canWear, wear } from './wardrobe'

it('keeps older profiles private and repairs locked or malformed choices', () => {
  const { style, ...older } = defaultSave()
  expect(readBackup(JSON.stringify(older)).style).toEqual(style)
  const invalid = { ...older, style: { frame: 'stars', title: 'rhythm', badge: 0 } }
  expect(parseSave(JSON.stringify(invalid)).style).toEqual(basicStyle)
  expect(() => readBackup(JSON.stringify(invalid))).toThrow()
  expect(earnedStyle(defaultSave(), { frame: 'constructor', title: '__proto__', badge: 1.5 })).toEqual(basicStyle)
})

it('keeps the public snapshot separate from private progress and later edits', () => {
  const save = defaultSave()
  save.streak.best = 3
  save.skills.rhythm.rounds = 5
  save.finishedChallenge = true
  save.style = { frame: 'stars', title: 'rhythm', badge: 6 }
  const published = portraitOf(save)
  expect(published).toEqual({ frame: 'stars', title: 'rhythm', badge: 6, portrait: 'gold', look: 'classic' })
  expect(readBackup(JSON.stringify(save))).toEqual(save)
  save.style.frame = 'vinyl'
  expect(published.frame).toBe('stars')
  expect(portraitOf(save).frame).toBe('vinyl')
  expect(readPortrait({ ...published, uid: 'private' })).toEqual(published)
  for (const bad of [{ look: 'invalid' }, { title: 'constructor' }, { frame: 'unknown' }, { badge: 12 }, { badge: -2 }]) {
    expect(readPortrait({ ...published, ...bad })).toBeNull()
  }
})

it('uses the starting Monday for each seasonal reward and keeps earned looks available', () => {
  const save = defaultSave()
  const rewards = [
    ['2026-12-28', 'frost'], ['2027-03-01', 'bloom'], ['2027-06-07', 'sun'], ['2027-09-06', 'leaf'],
  ] as const
  for (const [monday, look] of rewards) {
    expect(canWear(save, look)).toBe(false)
    save.weeks.unshift(monday)
    expect(readBackup(JSON.stringify(wear(save, look))).look).toBe(look)
  }
  expect(canWear(save, 'frost')).toBe(true)
  expect(earnedStyle(save, { frame: 'encore', badge: 10 })).toEqual({ frame: 'encore', title: 'none', badge: 10 })
})

it('round trips a layered public portrait and rejects extra or misplaced fields', () => {
  const look = { head: 'cap', neck: 'leaf', ears: 'frost' } as const
  const portrait = portraitOf({ ...defaultSave(), look })
  expect(readPortrait({ ...portrait })).toEqual(portrait)
  for (const bad of [{ ...look, uid: 'private' }, { ...look, ears: 'sun' }, { head: 'cap' }, ['leaf', 'sun']]) {
    expect(readPortrait({ ...portrait, look: bad })).toBeNull()
  }
})
