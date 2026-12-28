import { useDailyMode } from '../rounds/DailyMode'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultSave, withDailyRound } from '../state/save'
import { useSave } from '../state/store'
import { Daily } from './Daily'

vi.mock(import('../state/store'), async (original) => ({ ...await original(), useSave: vi.fn() }))
vi.mock('../rounds/Round', () => ({ Round: () => useDailyMode() ? 'Playable round' : 'Guided round' }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('shows results when a five-round daily is reopened and starts a new run on the next local day', () => {
  const day = '2026-12-27'
  let save = defaultSave()
  for (let round = 0; round < 5; round++) save = withDailyRound(save, day, 4000)
  vi.mocked(useSave).mockReturnValue(save)
  vi.stubGlobal('location', { hostname: 'localhost' })
  vi.setSystemTime(new Date(2026, 11, 27, 12))

  const finished = renderToStaticMarkup(createElement(Daily))
  expect(finished).toContain('Daily Practice complete')
  expect(finished).toContain('5 of 5 rounds complete')
  expect(finished).not.toContain('Playable round')

  vi.setSystemTime(new Date(2026, 11, 28, 12))
  const tomorrow = renderToStaticMarkup(createElement(Daily))
  expect(tomorrow).toContain('Round 1 of 5')
  expect(tomorrow).toContain('Playable round')
  expect(tomorrow).not.toContain('Daily Practice complete')
})
