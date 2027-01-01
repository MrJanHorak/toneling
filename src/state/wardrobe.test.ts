import { expect, it } from 'vitest'
import { LESSON_GOAL, LESSONS } from '../game/path'
import { readBackup } from './backup'
import { defaultSave, parseSave, withAssignmentRound } from './save'
import { canWear, lookIds, removeLayer, wear } from './wardrobe'

it('uses existing bests and skill records without changing the score', () => {
  const save = defaultSave()
  expect(lookIds.filter(id => canWear(save, id))).toEqual(['classic'])
  expect(wear(save, 'crown')).toBe(save)
  save.streak.best = 3
  save.path[LESSONS[0]!.id] = LESSON_GOAL
  for (const skill of Object.values(save.skills).slice(0, 5)) skill.rounds = 10
  expect(lookIds.filter(id => !canWear(save, id))).toEqual([
    'earcuff', 'scarf', 'ascot', 'pearls', 'laurel', 'studio', 'stars', 'monocle',
    'treble', 'sharp', 'explorer', 'baton', 'frost', 'bloom', 'sun', 'leaf',
  ])
  expect(readBackup(JSON.stringify(wear(save, 'crown')))).toEqual({ ...save, look: 'crown' })
})

it('restores a completed challenge from legacy backups and keeps the scarf after eviction', () => {
  const code = '1.test.sgapx2.Quiz'
  const first = withAssignmentRound(defaultSave(), code, 100)
  expect(canWear(first, 'scarf')).toBe(false)
  const { look, finishedChallenge, ...old } = withAssignmentRound(first, code, 300)
  let save = readBackup(JSON.stringify(old))
  expect(save).toEqual({ ...old, look, finishedChallenge })
  for (let i = 0; i < 60; i++) save = withAssignmentRound(save, '1.test' + i + '.sgapx2.Quiz', 100)
  expect(save.assignments.some(a => a.code === code)).toBe(false)
  expect(readBackup(JSON.stringify(wear(save, 'scarf'))).look).toBe('scarf')
})

it('repairs locked and unknown selections and rejects lossy backup imports', () => {
  for (const look of ['beanie', 'constructor', null]) {
    const text = JSON.stringify({ ...defaultSave(), look })
    expect(parseSave(text).look).toBe('classic')
    expect(() => readBackup(text)).toThrow()
  }
})

it('restores portrait colors, defaults older backups and rejects invalid choices', () => {
  const { portrait, ...legacy } = defaultSave()
  expect(readBackup(JSON.stringify(legacy)).portrait).toBe(portrait)
  expect(readBackup(JSON.stringify({ ...legacy, portrait: 'mint' })).portrait).toBe('mint')
  expect(() => readBackup(JSON.stringify({ ...legacy, portrait: 'bad' }))).toThrow()
})

it('layers five pieces, swaps only competing items and supports individual removal', () => {
  const save = defaultSave()
  save.streak.best = 3
  save.skills.rhythm.rounds = 10
  save.finishedChallenge = true
  save.weeks = ['2027-09-06', '2027-06-07', '2027-03-01', '2026-12-28']
  let dressed = save
  for (const id of ['headphones', 'crown', 'scarf', 'sun', 'bloom'] as const) dressed = wear(dressed, id)
  expect(dressed.look).toEqual({ ears: 'headphones', head: 'crown', neck: 'scarf', eyes: 'sun', clip: 'bloom' })
  expect(readBackup(JSON.stringify(dressed))).toEqual(dressed)
  const changed = wear(wear(wear(dressed, 'frost'), 'beanie'), 'leaf')
  expect(removeLayer(changed, 'eyes').look).toEqual({ ears: 'frost', head: 'beanie', neck: 'leaf', clip: 'bloom' })
  expect(wear(changed, 'classic')).toEqual(save)
  expect(removeLayer(wear(wear(save, 'scarf'), 'headphones'), 'ears').look).toBe('scarf')
})

it('keeps earned pieces when another layer is locked and rejects the damaged backup', () => {
  const data = JSON.stringify({ ...defaultSave(), finishedChallenge: true, look: { neck: 'scarf', head: 'crown' } })
  expect(parseSave(data).look).toBe('scarf')
  expect(() => readBackup(data)).toThrow()
})
