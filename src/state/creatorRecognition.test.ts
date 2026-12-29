import { expect, it } from 'vitest'
import { creatorRecognition } from './badges'

const one = { id: 'one', code: 'a', daily: true, remix: true }
const two = { id: 'two', code: 'b', daily: false, source: 'original' }
const three = { id: 'three', code: 'c', daily: false }

it('counts distinct live work including anonymous remixes', () => {
  expect(creatorRecognition([]).awards.every(a => !a.earned)).toBe(true)
  const book = creatorRecognition([one, two, { ...one, id: 'copy' }])
  expect(book.count).toBe(2)
  expect(book.awards.map(a => a.earned)).toEqual([true, false, true, false])
  expect(creatorRecognition([one, two, three], one).awards.every(a => a.earned)).toBe(true)
})

it('checks the actual pick and distinguishes permission from participation', () => {
  const book = creatorRecognition([one], { ...one, id: 'other' })
  expect(book.awards.map(a => a.earned)).toEqual([true, false, false, false])
  expect(creatorRecognition([one], { ...one, code: 'other' }).featured).toBeUndefined()
  expect(creatorRecognition([one], one).featured).toBe(one)
  expect(creatorRecognition([], one).featured).toBeUndefined()
})
