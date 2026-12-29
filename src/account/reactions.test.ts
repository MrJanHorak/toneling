import { expect, it, vi } from 'vitest'
import { changes, reactions } from './reactions'

vi.mock('./database', () => ({ db: null }))

it('adds, switches and clears exactly one choice across every reaction pair', () => {
  for (const before of [null, ...reactions]) {
    for (const after of [null, ...reactions]) {
      const delta = changes(before, after)
      for (const key of reactions) {
        expect(Number(before === key) + delta[key]).toBe(Number(after === key))
      }
    }
  }
})
