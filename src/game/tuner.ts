import { ATLAS } from '../content/atlas'
import type { AtlasTrack } from '../content/atlas'
import { createRng } from './rng'
import { MAX_SKILL } from './scoring'

/** 1: the melody against its band, far off. 2: the same, slightly off. 3: alone, from memory. */
export type TunerLevel = 1 | 2 | 3

export interface TunerPrompt {
  skill: 'tuner'
  /** The seed: regenerating from it gives the identical prompt. */
  id: string
  level: TunerLevel
  track: AtlasTrack
  /** How far the melody was knocked out of tune, in cents (100 = one semitone). */
  offset: number
}

interface TunerRules {
  /** Smallest and largest offset, either way. */
  offset: readonly [number, number]
  /** The fader reaches this far up and down: always past the answer. */
  reach: number
  /** Errors up to this count as in tune. */
  tolerance: number
  /** Beyond the tolerance, points fall to 37% every so many cents. */
  falloff: number
  /** What one press of − or + moves. */
  nudge: number
}

export const TUNER: Record<TunerLevel, TunerRules> = {
  1: { offset: [120, 600], reach: 700, tolerance: 12, falloff: 60, nudge: 5 },
  2: { offset: [25, 90], reach: 150, tolerance: 6, falloff: 25, nudge: 2 },
  3: { offset: [120, 450], reach: 600, tolerance: 20, falloff: 80, nudge: 5 },
}
export const TUNER_TRIES = 3

/**
 * Instruments whose samples are themselves 9 to 14 cents sharp (measured by recording A4 and
 * its neighbours). That is fine in a tune, but unfair where 6 cents decide.
 */
const SHARP_SAMPLES = new Set<string>(['piano', 'choir', 'dulcimer'])
const true440 = ({ band }: AtlasTrack) => !SHARP_SAMPLES.has(band.melody) && !SHARP_SAMPLES.has(band.harmony)

export function makeTunerPrompt(seed: string, level: TunerLevel): TunerPrompt {
  const rng = createRng(seed)
  // Without a band there is nothing to tune to.
  const tracks = ATLAS.filter((t) => (level === 3 || t.backing !== 'none') && (level !== 2 || true440(t)))
  const [low, high] = TUNER[level].offset
  return {
    skill: 'tuner', id: seed, level,
    track: rng.pick(tracks),
    offset: rng.int(low, high) * (rng.chance(0.5) ? 1 : -1),
  }
}

/** `error` in cents: how far the melody still sounds from its true pitch, positive = too high. */
export function scoreTuning(error: number, level: TunerLevel): number {
  const { tolerance, falloff } = TUNER[level]
  const beyond = Math.max(0, Math.abs(error) - tolerance)
  return Math.round(MAX_SKILL * Math.exp(-beyond / falloff))
}

export const inTune = (error: number, level: TunerLevel) => Math.abs(error) <= TUNER[level].tolerance

export interface TuningHint {
  headline: string
  advice: string
  /** 0 (there) to 6 (far), for the warmth pips. */
  steps: number
  warmth: string
}

export function tuningHint(error: number, level: TunerLevel): TuningHint {
  const size = Math.abs(error)
  const high = error > 0
  const steps = Math.min(6, Math.max(1, Math.ceil((size / TUNER[level].reach) * 8)))
  const about =
    size < 15 ? 'by a hair'
    : size < 38 ? 'by about a quarter of a semitone'
    : size < 75 ? 'by about half a semitone'
    : size < 135 ? 'by about a semitone'
    : `by about ${Math.round(size / 100) <= 1 ? 'one and a half' : Math.round(size / 100)} semitones`
  return {
    headline: high ? 'Still too high' : 'Still too low',
    advice: `It sounds too ${high ? 'high' : 'low'} ${about}. Slide it ${high ? 'down' : 'up'}.`,
    steps,
    warmth: ['Right there', 'Hot', 'Warm', 'Lukewarm', 'Cool', 'Cold', 'Freezing'][steps]!,
  }
}

/** Cents in words for the reveal, e.g. "3 cents too low". */
export const centsText = (error: number) =>
  error === 0 ? 'exactly in tune' : `${Math.abs(error)} ${Math.abs(error) === 1 ? 'cent' : 'cents'} too ${error > 0 ? 'high' : 'low'}`
