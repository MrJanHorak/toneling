import { expect, it } from 'vitest'
import { defaultSave } from './save'
import { readBackup } from './backup'
import { collectionPath, parseCollections, parseFollowing, readCollection } from './discovery'
import { starters, suggestions } from '../game/community'

const list = { name: 'Warm up 🎶', codes: starters.slice(0, 3) }
it('limits private subscriptions and repairs invalid collection entries', () => {
  expect(parseFollowing(['abc', 2, 'abc', 'Invalid', null])).toEqual(['abc'])
  expect(parseFollowing(Array.from({ length: 30 }, (_, i) => 'abc' + i))).toHaveLength(20)
  expect(parseCollections([null, { ...list, codes: [...list.codes, ...list.codes, 'bad'] }, list])).toEqual([list])
})

it('reads legacy backups and rejects lossy imports', () => {
  const { following, collections, ...old } = defaultSave()
  expect(readBackup(JSON.stringify(old))).toEqual({ ...old, following, collections })
  const data = { ...old, following: ['echo'], collections: [list] }
  expect(readBackup(JSON.stringify(data))).toEqual(data)
  expect(() => readBackup(JSON.stringify({ ...data, collections: [list, list] }))).toThrow()
})

it('round trips Unicode and order without accepting partial links', () => {
  const token = collectionPath(list).split('/').at(-1)!
  expect(readCollection(token)).toEqual(list)
  for (const bad of ['!', token.slice(1), 'x'.repeat(25001), collectionPath({ ...list, codes: ['bad'] }).slice(13)]) {
    expect(readCollection(bad)).toBeNull()
  }
})

it('puts unfinished sets ahead of follows, fresh sets and completed practice', () => {
  const [a, b, c, d] = starters as string[]
  const save = defaultSave()
  save.following = ['echo']
  save.assignments = [{ code: a!, totals: [50] }, { code: b!, totals: Array(6).fill(300) }]
  const cards = [{ code: b! }, { code: d! }, { code: a! }, { code: c!, listing: { handle: 'echo' } }]
  expect(suggestions(cards, save, '2026-12-28').map(x => x.code)).toEqual([a, c, d, b])
})
