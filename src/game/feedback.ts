import { fifthsPosition, keyName, sameKey, signedFifths } from './theory'
import type { MusicalKey } from './theory'

const WARMTH = ['Same signature', 'Hot', 'Warm', 'Lukewarm', 'Cool', 'Cold', 'Freezing'] as const

export interface KeyHint {
  /** 0 (right signature) to 6 (opposite side of the wheel). */
  steps: number
  warmth: (typeof WARMTH)[number]
  headline: string
  /** What to do next, without naming the answer. */
  advice: string
}

export function keyHint(guess: MusicalKey, truth: MusicalKey): KeyHint {
  const signed = signedFifths(guess, truth)
  const steps = Math.abs(signed)
  const warmth = WARMTH[steps]!

  if (sameKey(guess, truth)) {
    return { steps, warmth, headline: `${keyName(truth)}, exactly!`, advice: 'You found home.' }
  }
  if (steps === 0) {
    return {
      steps,
      warmth,
      headline: truth.mode === 'minor' ? 'Relative minor!' : 'Relative major!',
      advice: `Right notes, wrong home. The tune settles on the ${truth.mode} partner of your pick.`,
    }
  }
  if (guess.tonic === truth.tonic) {
    return {
      steps,
      warmth,
      headline: 'Right tonic, wrong mode!',
      advice: `Home is right. Listen to the third note of the scale: it's ${truth.mode === 'minor' ? 'darker (minor)' : 'brighter (major)'}.`,
    }
  }
  const fifths = `${steps} fifth${steps === 1 ? '' : 's'}`
  if (steps === 6) {
    return { steps, warmth, headline: `${fifths} away`, advice: 'Try the opposite side of the wheel.' }
  }
  return {
    steps,
    warmth,
    headline: `${fifths} ${signed > 0 ? 'sharp' : 'flat'}`,
    advice: `Move ${steps} ${steps === 1 ? 'step' : 'steps'} ${signed > 0 ? 'counter-clockwise' : 'clockwise'}.`,
  }
}

/** Accidentals in a key signature, e.g. "2 sharps". */
export function signatureText(key: MusicalKey): string {
  const p = fifthsPosition(key)
  if (p === 0) return 'no sharps or flats'
  const count = p <= 6 ? p : 12 - p
  return `${count} ${p <= 6 ? 'sharp' : 'flat'}${count === 1 ? '' : 's'}`
}

/** One coaching line about overall timing, or null when there is nothing consistent to say. */
export function timingAdvice(deltasMs: readonly number[]): string | null {
  if (deltasMs.length < 2) return null
  const mean = deltasMs.reduce((a, b) => a + b, 0) / deltasMs.length
  if (Math.abs(mean) < 15) return 'Your taps sit right in the pocket.'
  const ms = Math.round(Math.abs(mean))
  return mean > 0
    ? `You're about ${ms} ms late on average. Feel the next beat coming.`
    : `You're about ${ms} ms early on average. Let the beat come to you.`
}

export function tempoFeedback(guess: number, truth: number, badge?: string) {
  if (guess === truth) return `${truth} BPM on the nose.`
  if (badge) return `You felt it ${guess < truth ? 'half' : 'twice'} as fast. It ran at ${truth} BPM.`
  const off = Math.abs(guess - truth)
  return `Tempo was ${truth} BPM, so your guess was ${off} too ${guess > truth ? 'fast' : 'slow'}.`
}
