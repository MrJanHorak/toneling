import { stepToMidi } from './theory'
import type { MusicalKey, Step } from './theory'

export interface SungNote {
  step: Step
  /** How far off the step it was sung: positive = too high. */
  cents: number
  /** Octaves between the singer and the written tune. */
  octave: number
}

/** Notes further than this from every choice aren't any of them. */
export const SUNG_LIMIT = 90
/** Beyond this the singer has moved to another octave. */
const REGISTER_CHANGE = 350

/**
 * The choice a sung pitch comes closest to, in whatever octave suits the voice. Once the
 * singer's octave is known, pass it in: only then can low do and high do be told apart.
 */
export function sungStep(
  midi: number, key: MusicalKey, choices: readonly Step[], octave: number | null = null,
): SungNote {
  let best: SungNote | null = null
  for (const oct of octave === null ? [0, -1, 1, -2, 2, -3, 3] : [octave]) {
    for (const step of choices) {
      const cents = Math.round((midi - stepToMidi(step, key) - 12 * oct) * 100)
      // On a tie the lower step wins: melodies start near home, not at the top.
      const better = !best || Math.abs(cents) < Math.abs(best.cents) || (cents === best.cents && step < best.step)
      if (better) best = { step, cents, octave: oct }
    }
  }
  if (octave !== null && Math.abs(best!.cents) > REGISTER_CHANGE) return sungStep(midi, key, choices)
  return best!
}
