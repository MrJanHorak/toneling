import { CATALOG } from '../content/catalog'
import type { Track } from '../content/catalog'
import type { Groove } from '../content/arrange'
import { computeDifficulty } from './difficulty'
import type { DifficultyScore } from './difficulty'
import { createRng } from './rng'
import { attemptPoints, MAX_SKILL } from './scoring'
import { keyAtPosition, mod } from './theory'
import type { MusicalKey } from './theory'

/** How beats group and split: twos, threes, or beats that roll in three. */
export type PulseFeel = Groove['feel']

export interface UnmaskPrompt {
  skill: 'unmask'
  /** The seed: regenerating from it gives the identical prompt. */
  id: string
  track: Track
  /** The key it is played in, `transpose` semitones from the printed one. */
  key: MusicalKey
  transpose: number
  bpm: number
  feel: PulseFeel
  difficulty: DifficultyScore
}

/** Signatures in play per level, as in Key Wheel: near C first, then the whole circle. */
const KEY_REACH = { 1: 1, 2: 3, 3: 6 } as const

/** Same tune, new key and a slightly different tempo, so answers can't be memorized. */
export function makeUnmaskPrompt(seed: string, level: 1 | 2 | 3): UnmaskPrompt {
  const rng = createRng(seed)
  const track = rng.pick(CATALOG)
  const { tune } = track
  const reach = KEY_REACH[level]
  const key = keyAtPosition(rng.int(-reach, level === 3 ? 5 : reach), tune.mode)
  const bpm = Math.round(track.bpm * (0.95 + rng.int(0, 10) / 100))
  const pitches = tune.notes.flatMap(([midi]) => (midi === null ? [] : [midi]))
  return {
    skill: 'unmask',
    id: seed,
    track,
    key,
    transpose: mod(key.tonic - tune.keyTonic + 5, 12) - 5,
    bpm,
    feel: track.groove.feel,
    difficulty: computeDifficulty({
      noteRangeSemitones: Math.max(...pitches) - Math.min(...pitches),
      chromaticism: 0,
      onsetsPerBeat: pitches.length / (8 * tune.beatsPerBar),
      bpm,
    }),
  }
}


/** Two tries: full marks, then half. With three choices, a third would be a giveaway. */
export const PULSE_TRIES = 2
export const meterPoints = (guess: PulseFeel, truth: PulseFeel, attempt: number) =>
  guess === truth ? MAX_SKILL / (attempt + 1) : 0

/** Every stem beyond drums and bass takes 10% off the key score. */
export const stemPenalty = (points: number, stemsHeard: number) =>
  attemptPoints(points, Math.max(0, stemsHeard - 2))

/** Points at what to listen for next, without naming the answer. */
export function meterHint(guess: PulseFeel, truth: PulseFeel): string {
  if ((guess === 'compound') !== (truth === 'compound')) {
    return truth === 'compound'
      ? 'Listen inside one beat. The quick hits don’t fall in even pairs.'
      : 'Listen inside one beat. The quick hits split it evenly, so nothing rolls.'
  }
  return 'The inside of the beat is right. Now count how many beats pass before the pattern starts over.'
}

export const METER_FACT: Record<PulseFeel, string> = {
  simple: 'Beats group in twos and fours, and each one splits evenly.',
  triple: 'Beats group in threes: strong, light, light.',
  compound: 'Each beat rolls in three: 1-la-li, 2-la-li.',
}

const TAP_GAP = 2.5

/** Tempo of a run of taps in seconds, from the middle gap so one slip doesn't matter. */
export function tapTempo(taps: readonly number[]): number | null {
  const recent = taps.slice(-9)
  const gaps = recent.slice(1).map((t, i) => t - recent[i]!).sort((a, b) => a - b)
  if (gaps.length < 3) return null
  const middle = (gaps[Math.floor((gaps.length - 1) / 2)]! + gaps[Math.ceil((gaps.length - 1) / 2)]!) / 2
  return Math.round(60 / middle)
}

/** Adds a tap, starting over after a pause. */
export const addTap = (taps: readonly number[], time: number): number[] =>
  taps.length > 0 && time - taps.at(-1)! < TAP_GAP ? [...taps, time] : [time]
