import { describe, expect, it } from 'vitest'
import { ATLAS } from '../content/atlas'
import { DAILY_ROUNDS, dailyPrompts } from './daily'
import { countryName } from './geo'
import { litSquares, shareText } from './share'

const DAYS = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))

describe('daily set', () => {
  it('is the same for everyone on a date, rotates across all skills, and ends on the map', () => {
    const skills = new Set<string>()
    for (const day of DAYS) {
      const prompts = dailyPrompts(day)
      expect(prompts).toEqual(dailyPrompts(day))
      expect(prompts).toHaveLength(DAILY_ROUNDS)
      expect(prompts[DAILY_ROUNDS - 1]!.skill).toBe('atlas')
      for (const p of prompts) skills.add(p.skill)
    }
    expect(skills).toEqual(new Set(['sequence', 'rhythm', 'key', 'tuner', 'odd', 'unmask', 'atlas']))
    const tunes = new Set(DAYS.map((day) => JSON.stringify(dailyPrompts(day)[4])))
    expect(tunes.size).toBeGreaterThan(10)
  })
})

describe('share card', () => {
  const result = { day: '2027-01-02', totals: [5000, 4999, 2500, 1, 0], streak: 3 }
  const skills = dailyPrompts(result.day).map((p) => p.skill)

  it('lights squares by score', () => {
    expect(result.totals.map(litSquares)).toEqual([5, 4, 3, 1, 0])
  })
  it('reads as plain text', () => {
    expect(shareText(result, skills, 'https://example.org/')).toBe(
      [
        'Toneling Daily 2027-01-02', '12,500 / 25,000, 3-day streak',
        '🎼 🟩🟩🟩🟩🟩', '🥁 🟩🟩🟩🟩⬛', '🎹 🟩🟩🟩⬛⬛', '🥁 🟩⬛⬛⬛⬛', '🌍 ⬛⬛⬛⬛⬛', 'https://example.org/',
      ].join('\n'),
    )
    expect(shareText({ ...result, streak: 1 }, skills)).not.toMatch(/streak|http/)
  })
  it('never gives an answer away', () => {
    for (const day of DAYS) {
      const text = shareText({ day, totals: Array(DAILY_ROUNDS).fill(3000), streak: 2 }, skills)
      for (const t of ATLAS) {
        expect(text).not.toContain(t.title)
        expect(text).not.toContain(countryName(t.originCountryIso))
      }
      expect(text).not.toMatch(/major|minor|BPM/i)
    }
  })
})
