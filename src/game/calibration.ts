import { mod } from './theory'

export type Calibration =
  | { ok: true; latencyMs: number }
  | { ok: false; reason: 'too-few' | 'uneven' }

/** Furthest a tap may sit from the player's own median before the take is rejected. */
const MAX_SPREAD_MS = 70

/**
 * Median delay of taps against a steady click. The delay is measured modulo the click
 * spacing, from 100 ms early up to the rest of the beat late: wide enough for Bluetooth.
 */
export function measureLatency(tapsMs: readonly number[], spacingMs: number): Calibration {
  if (tapsMs.length < 3) return { ok: false, reason: 'too-few' }
  const deltas = tapsMs.map((t) => mod(t + 100, spacingMs) - 100).sort((a, b) => a - b)
  const middle = deltas.length / 2
  const median =
    deltas.length % 2 ? deltas[Math.floor(middle)]! : (deltas[middle - 1]! + deltas[middle]!) / 2
  // One stray tap is fine as long as three agree.
  const agreeing = deltas.filter((d) => Math.abs(d - median) <= MAX_SPREAD_MS)
  if (agreeing.length < 3) return { ok: false, reason: 'uneven' }
  return { ok: true, latencyMs: Math.round(median) }
}
