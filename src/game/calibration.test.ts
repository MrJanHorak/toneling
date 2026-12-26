import { describe, expect, it } from 'vitest'
import { measureLatency } from './calibration'

describe('measureLatency', () => {
  const taps = (deltas: number[]) => deltas.map((d, i) => i * 750 + d)

  it('takes the median of steady taps', () => {
    expect(measureLatency(taps([40, 52, 48, 60]), 750)).toEqual({ ok: true, latencyMs: 50 })
  })
  it('handles early tappers and Bluetooth delays', () => {
    expect(measureLatency(taps([-30, -20, -25, -25]), 750)).toEqual({ ok: true, latencyMs: -25 })
    expect(measureLatency(taps([300, 310, 290, 300]), 750)).toEqual({ ok: true, latencyMs: 300 })
  })
  it('forgives one stray tap, rejects uneven or missing ones', () => {
    expect(measureLatency(taps([40, 50, 45, 300]), 750)).toMatchObject({ ok: true })
    expect(measureLatency(taps([0, 150, 300, 450]), 750)).toEqual({ ok: false, reason: 'uneven' })
    expect(measureLatency(taps([0, 10]), 750)).toEqual({ ok: false, reason: 'too-few' })
  })
})
