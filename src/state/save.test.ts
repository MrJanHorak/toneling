import { describe, expect, it } from 'vitest'
import {
  accuracy, activeStreak, dailyTotals, defaultSave, dueSpots, parseSave, withDailyRound, withRound,
} from './save'
import type { SaveData } from './save'

const finishDaily = (data: SaveData, day: string) =>
  [1, 2, 3, 4, 5].reduce((d) => withDailyRound(d, day, 4000), data)

describe('parseSave', () => {
  it('falls back to defaults for missing or broken data', () => {
    for (const bad of [null, '', '{', '[]', '42', 'null', '{"settings":7,"daily":[]}']) {
      expect(parseSave(bad)).toEqual(defaultSave())
    }
  })

  it('round-trips valid data and repairs only the bad fields', () => {
    const saved = finishDaily(defaultSave(), '2026-12-26')
    expect(parseSave(JSON.stringify(saved))).toEqual(saved)
    const damaged = { ...saved, latencyMs: 9999, settings: { ...saved.settings, syllables: 'nope' } }
    const fixed = parseSave(JSON.stringify(damaged))
    expect(fixed.latencyMs).toBe(400)
    expect(fixed.settings.syllables).toBe('takadimi')
    expect(fixed.streak).toEqual(saved.streak)
  })
})

describe('streak', () => {
  it('grows once per day, on the fifth round', () => {
    let d = defaultSave()
    for (let i = 0; i < 4; i++) d = withDailyRound(d, '2026-12-30', 1000)
    expect(d.streak.current).toBe(0)
    d = withDailyRound(d, '2026-12-30', 1000)
    expect(d.streak.current).toBe(1)
    expect(withDailyRound(d, '2026-12-30', 1000)).toBe(d)
    d = finishDaily(d, '2026-12-31')
    d = finishDaily(d, '2027-01-01')
    expect(d.streak).toEqual({ current: 3, best: 3, lastDay: '2027-01-01' })
  })

  it('stays alive the next day, resets after a missed one, and keeps the best', () => {
    let d = finishDaily(finishDaily(defaultSave(), '2026-12-01'), '2026-12-02')
    expect(activeStreak(d, '2026-12-03')).toBe(2)
    expect(activeStreak(d, '2026-12-04')).toBe(0)
    d = finishDaily(d, '2026-12-04')
    expect(d.streak).toMatchObject({ current: 1, best: 2 })
  })

  it('earns freezes every 7 days up to 2 and bridges a single missed day', () => {
    let d = defaultSave()
    for (let i = 1; i <= 7; i++) d = finishDaily(d, `2026-12-${String(i).padStart(2, '0')}`)
    expect(d.streak).toMatchObject({ current: 7, best: 7, freezes: 1, freezeMilestone: 7 })
    // Skip 2026-12-08: streak stays alive on 2026-12-09 and consumes the freeze.
    expect(activeStreak(d, '2026-12-09')).toBe(7)
    d = finishDaily(d, '2026-12-09')
    expect(d.streak.current).toBe(8)
    expect(d.streak.freezes).toBeUndefined()
    // Reach day 21 without missing again: capped at 2 freezes.
    for (let i = 10; i <= 22; i++) d = finishDaily(d, `2026-12-${String(i).padStart(2, '0')}`)
    expect(d.streak.current).toBe(21)
    expect(d.streak.freezes).toBe(2)
    expect(parseSave(JSON.stringify(d)).streak).toEqual(d.streak)
  })

  it('keeps finished days for the share cards, newest first, and survives a reload', () => {
    let d = defaultSave()
    for (let i = 1; i <= 20; i++) d = finishDaily(d, `2026-12-${String(i).padStart(2, '0')}`)
    expect(d.history).toHaveLength(14)
    expect(d.history[0]).toMatchObject({ day: '2026-12-20', streak: 20 })
    expect(d.history[0]!.totals).toHaveLength(5)
    expect(parseSave(JSON.stringify(d))).toEqual(d)
    expect(parseSave('{"history":[{"day":"x","totals":[]},7,{"day":"2026-12-01","totals":[1]}]}').history).toEqual([])
  })

  it('starts a fresh daily on a new day', () => {
    const d = withDailyRound(defaultSave(), '2026-12-01', 1000)
    expect(dailyTotals(d, '2026-12-01')).toEqual([1000])
    expect(dailyTotals(d, '2026-12-02')).toEqual([])
  })

  it('keeps a finished daily closed after a different date becomes active', () => {
    const finished = finishDaily(defaultSave(), '2026-12-01')
    const nextDay = withDailyRound(finished, '2026-12-02', 1000)
    const reloaded = parseSave(JSON.stringify(nextDay))
    expect(dailyTotals(reloaded, '2026-12-01')).toEqual([4000, 4000, 4000, 4000, 4000])
    expect(withDailyRound(reloaded, '2026-12-01', 5000)).toBe(reloaded)
    expect(dailyTotals(reloaded, '2026-12-02')).toEqual([1000])
  })
})

describe('skills and weak spots', () => {
  it('tracks accuracy and ranks what gets missed', () => {
    const round = (points: number, id: string, missed: boolean) => ({
      total: points * 5,
      scores: [{ skill: 'key' as const, points }],
      tested: [{ kind: 'key' as const, id, missed }],
    })
    let d = defaultSave()
    expect(accuracy(d, 'key')).toBeNull()
    d = withRound(d, round(1000, 'C major', false))
    d = withRound(d, round(500, 'A minor', true))
    d = withRound(d, round(600, 'D major', true))
    d = withRound(d, round(900, 'D major', false))
    expect(accuracy(d, 'key')).toBeCloseTo(0.75)
    expect(dueSpots(d, 'key')).toEqual(['A minor', 'D major'])
  })

  it('keeps a miss in the queue until it went right twice', () => {
    const round = (...missed: boolean[]) => ({
      total: 0,
      scores: [],
      tested: missed.map((m) => ({ kind: 'interval' as const, id: 'tritone up', missed: m })),
    })
    let d = withRound(defaultSave(), round(false))
    expect(dueSpots(d, 'interval')).toEqual([])
    d = withRound(d, round(false, true)) // one miss in a round is enough
    expect(d.weakSpots.interval['tritone up']).toEqual({ seen: 3, missed: 1, owed: 2 })
    d = withRound(d, round(false, false)) // twice in one round is one comeback
    expect(dueSpots(d, 'interval')).toEqual(['tritone up'])
    d = withRound(d, round(false))
    expect(dueSpots(d, 'interval')).toEqual([])
    expect(parseSave(JSON.stringify(d))).toEqual(d)
  })

  it('queues what older saves show was missed often', () => {
    const old = { weakSpots: { key: { 'E major': { seen: 3, missed: 1 }, 'G major': { seen: 9, missed: 1 } } } }
    expect(dueSpots(parseSave(JSON.stringify(old)), 'key')).toEqual(['E major'])
  })
})
