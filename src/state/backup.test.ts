import { expect, it, vi } from 'vitest'
import { defaultSave, replayChallenge, withAssignmentRound, withDailyRound } from './save'
import { preserveCalibration, readBackup } from './backup'
import { getSave, updateSave } from './store'

it('restores daily history, first scores, replay progress and saved links', () => {
  const code = '1.test.sgapx1.Quiz'
  let save = withAssignmentRound(defaultSave(), code, 4200)
  save.favorites = [code]
  for (let i = 0; i < 5; i++) save = withDailyRound(save, '2026-12-22', 3000)
  save = replayChallenge(replayChallenge(save, code), code, 4500)
  expect(readBackup(JSON.stringify(save))).toEqual(save)
  const { favorites, ...legacy } = save
  expect(readBackup(JSON.stringify(legacy)).favorites).toEqual([])
})

it('refuses broken, unrelated, future and silently repaired backups', () => {
  const save = defaultSave()
  for (const value of [null, { version: 1 }, { ...save, version: 2 }, { ...save, favorites: ['bad'] },
    { ...save, daily: { day: null, totals: [9999] } }, { ...save, daily: { day: '2026-02-31', totals: [2000] } }, { ...save, settings: {} }]) {
    expect(() => readBackup(JSON.stringify(value))).toThrow()
  }
  expect(() => readBackup('{')).toThrow()
})

it('retains both device calibrations and rolls back failed guest writes', () => {
  const before = getSave()
  const current = { ...before, latencyMs: 60, clapLatencyMs: 80 }
  expect(preserveCalibration(current, defaultSave())).toMatchObject({ latencyMs: 60, clapLatencyMs: 80 })
  vi.stubGlobal('localStorage', { setItem() { throw Error('blocked') } })
  try {
    expect(() => updateSave(() => current, true)).toThrow()
    expect(getSave()).toBe(before)
  } finally { vi.unstubAllGlobals() }
})
