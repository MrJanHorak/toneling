/** Lowest and highest sung notes we follow: about E2 to C6. */
const MIN_HZ = 80
const MAX_HZ = 1050
/** Quieter than this is silence, breath or the room. */
const MIN_RMS = 0.008
/** How periodic a sound has to be to count as a note, 0..1. */
const MIN_CLARITY = 0.85

/**
 * Fundamental frequency of a voice or an instrument, or null for silence and noise. Uses the
 * normalised square difference (McLeod & Wyvill, 2005): at the right period, the signal lines
 * up with itself.
 */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  let energy = 0
  for (const x of samples) energy += x * x
  if (Math.sqrt(energy / samples.length) < MIN_RMS) return null

  const shortest = Math.floor(sampleRate / MAX_HZ)
  const longest = Math.min(Math.ceil(sampleRate / MIN_HZ), Math.floor(samples.length / 2))
  const match = new Float32Array(longest + 1)
  for (let lag = shortest - 1; lag <= longest; lag++) {
    let product = 0
    let norm = 0
    for (let i = 0; i + lag < samples.length; i++) {
      const a = samples[i]!
      const b = samples[i + lag]!
      product += a * b
      norm += a * a + b * b
    }
    match[lag] = norm > 0 ? (2 * product) / norm : 0
  }

  // Peaks repeat at every multiple of the period, so the first one that is nearly the highest
  // is the note, and later ones are octaves below it.
  const peaks: number[] = []
  for (let lag = shortest; lag < longest; lag++) {
    if (match[lag]! > 0 && match[lag]! >= match[lag - 1]! && match[lag]! > match[lag + 1]!) peaks.push(lag)
  }
  const best = Math.max(...peaks.map((lag) => match[lag]!))
  if (!(best >= MIN_CLARITY)) return null
  const lag = peaks.find((p) => match[p]! >= 0.93 * best)!
  const [left, middle, right] = [match[lag - 1]!, match[lag]!, match[lag + 1]!]
  const curve = left - 2 * middle + right
  return sampleRate / (lag + (curve === 0 ? 0 : (left - right) / (2 * curve)))
}

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440)

/** A note counts once it has been held this long. */
const HOLD_S = 0.28
/** How far a held note may wander, in semitones: room for vibrato, but not for a scale step. */
const WANDER = 0.8
/** Silence this long means the next note is a new one, even at the same pitch. */
const GAP_S = 0.1

/** Turns a stream of pitch readings into single sung notes. */
export class NoteCatcher {
  private held: { midi: number; time: number }[] = []
  private caught = false
  private lastVoiced = -Infinity

  /** Give it every reading in order. Returns the note's pitch at the moment it has been held. */
  push(midi: number | null, time: number): number | null {
    if (midi === null) {
      if (time - this.lastVoiced > GAP_S) this.reset()
      return null
    }
    this.lastVoiced = time
    const middle = this.median()
    if (middle !== null && Math.abs(midi - middle) > WANDER) this.reset()
    this.held.push({ midi, time })
    // Judge the latest stretch only: voices slide into a note.
    this.held = this.held.filter((r) => time - r.time <= HOLD_S * 1.3)
    if (this.caught || time - this.held[0]!.time < HOLD_S) return null
    this.caught = true
    return this.median()
  }

  reset() {
    this.held = []
    this.caught = false
  }

  private median(): number | null {
    const sorted = this.held.map((r) => r.midi).sort((a, b) => a - b)
    return sorted[Math.floor(sorted.length / 2)] ?? null
  }
}
