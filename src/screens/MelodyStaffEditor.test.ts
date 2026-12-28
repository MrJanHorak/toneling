import { describe, expect, it } from 'vitest'
import { staffStepAtY } from './MelodyStaffEditor'

describe('melody staff pitch placement', () => {
  it('maps the ledger line and treble staff positions to C4 through C5', () => {
    expect([112, 106, 100, 94, 88, 82, 76, 70].map(staffStepAtY)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(staffStepAtY(130)).toBe(1)
    expect(staffStepAtY(52)).toBe(8)
  })
})
