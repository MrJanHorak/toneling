import { expect, it, vi } from 'vitest'
import { bonusCutoff, starters } from '../game/community'
import { listings } from './community'

const read = vi.hoisted(() => vi.fn())
vi.mock('./database', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(), limit: vi.fn(), orderBy: vi.fn(), query: vi.fn(), where: vi.fn(), getDocsFromServer: read,
}))

const day = '2026-12-28'
function listing(id: string, offset: number) {
  const createdAt = { toMillis: () => bonusCutoff(day).getTime() + offset }
  return { id, data: () => ({ code: starters[0], daily: true }), get: () => createdAt }
}

it('reuses a short page and excludes listings at or after the daily cutoff', async () => {
  read.mockReset().mockResolvedValueOnce({ docs: [listing('new', 10), listing('at', 0), listing('old', -1)] })
  const page = await listings(day)
  expect(page.rows).toHaveLength(3)
  expect(page.pick?.id).toBe('old')
  expect(read).toHaveBeenCalledOnce()
})

it('still fetches older candidates when a full page might hide them', async () => {
  read.mockReset().mockResolvedValueOnce({ docs: Array.from({ length: 40 }, (_, i) => listing(String(i), 50 - i)) })
    .mockResolvedValueOnce({ docs: [listing('earlier', -1)] })
  expect((await listings(day)).pick?.id).toBe('earlier')
  expect(read).toHaveBeenCalledTimes(2)
})
