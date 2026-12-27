import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultSave, withDailyRound, withRound } from '../state/save'
import type { SaveData } from '../state/save'
import { useSave } from '../state/store'
import { AccountProgress } from './AccountProgress'

vi.mock(import('../state/store'), async (original) => ({ ...await original(), useSave: vi.fn() }))

afterEach(() => vi.useRealTimers())

function renderProgress(save: SaveData) {
  vi.mocked(useSave).mockReturnValue(save)
  return renderToStaticMarkup(createElement(AccountProgress))
}

it('links to the next lesson and Comebacks, and shows only completed daily scores', () => {
  vi.setSystemTime(new Date(2026, 11, 28, 12))
  let save = withRound(defaultSave(), {
    total: 0, scores: [{ skill: 'key', points: 0 }], tested: [{ kind: 'key', id: 'C major', missed: true }],
  })
  save.path = { shape: 2, beat: 1 }
  for (const day of ['2026-12-24', '2026-12-25', '2026-12-27']) {
    for (let round = 0; round < 5; round++) save = withDailyRound(save, day, 4000)
  }
  save = withDailyRound(save, '2026-12-28', 4000)

  const page = renderProgress(save)
  expect(page).toContain('href="#/path/beat"')
  expect(page).toContain('href="#/comebacks"')
  expect(page).toContain('1 item to revisit')
  expect(page).toMatch(/Current streak<\/dt><dd[^>]*>1 day/)
  expect(page).toMatch(/Best streak<\/dt><dd[^>]*>2 days/)
  expect(page).toContain('20,000')
  expect(page.indexOf('dateTime="2026-12-27"')).toBeLessThan(page.indexOf('dateTime="2026-12-24"'))
  expect(page).not.toContain('dateTime="2026-12-28"')
})

it('shows a completed daily from a legacy save while skipping an invalid history date', () => {
  const totals = [1000, 2000, 3000, 4000, 5000]
  const page = renderProgress({
    ...defaultSave(),
    daily: { day: '2026-12-24', totals },
    history: [{ day: '2026-13-01', streak: 1, totals }],
  })
  expect(page).toContain('dateTime="2026-12-24"')
  expect(page).toContain('15,000')
  expect(page).not.toContain('2026-13-01')
})
