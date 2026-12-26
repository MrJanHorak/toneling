import { computeDifficulty } from './difficulty'
import type { DifficultyScore } from './difficulty'
import { generateRhythm, minIoiBeats, onsetBeats } from './rhythm'
import type { MeterFeel, RhythmPattern } from './rhythm'
import { createRng } from './rng'
import type { Rng } from './rng'
import { contourOf, stepToSemitones } from './theory'
import type { Direction, KeyMode, MusicalKey, Step } from './theory'
import type { AtlasPrompt } from './atlas'
import type { UnmaskPrompt } from './unmask'

export interface MelodyNote {
  step: Step
  beat: number
  durationBeats: number
}

interface PromptBase {
  /** The seed: regenerating from it gives the identical prompt. */
  id: string
  bpm: number
  difficulty: DifficultyScore
}

export interface KeyPrompt extends PromptBase {
  skill: 'key'
  key: MusicalKey
  melody: MelodyNote[]
}

export interface RhythmPrompt extends PromptBase {
  skill: 'rhythm'
  pattern: RhythmPattern
  onsets: number[]
  /** Densest gap inside the pattern, in ms. Drives the tap tolerances. */
  minIoiMs: number
}

export interface SequencePrompt extends PromptBase {
  skill: 'sequence'
  tier: SequenceTier
  key: MusicalKey
  melody: MelodyNote[]
  steps: Step[]
  contour: Direction[]
  /** Which notes fall on strong beats (1 and 3): the ones the Skeleton Hint keeps. */
  strong: boolean[]
  /** Steps offered as answers, low to high. */
  choices: Step[]
}

export type Prompt = KeyPrompt | RhythmPrompt | SequencePrompt | UnmaskPrompt | AtlasPrompt
export type Skill = Prompt['skill']

export type KeyLevel = 1 | 2 | 3
export type RhythmLevel = 1 | 2 | 3
export type SequenceTier = 0 | 1 | 2 | 3

function melodyDifficulty(melody: readonly MelodyNote[], mode: KeyMode, bpm: number) {
  const pitches = melody.map((n) => stepToSemitones(n.step, mode))
  const last = melody.at(-1)!
  return computeDifficulty({
    noteRangeSemitones: Math.max(...pitches) - Math.min(...pitches),
    chromaticism: 0, // Phase 1 material is strictly diatonic.
    onsetsPerBeat: melody.length / (last.beat + last.durationBeats),
    bpm,
  })
}

// ---------------------------------------------------------------- Key

/** Signatures (wheel positions) per level: near C first, then the whole circle. */
const KEY_REACH: Record<KeyLevel, number> = { 1: 1, 2: 3, 3: 6 }

/**
 * Four bars that pin down one key: opens on a tonic-chord tone, closes on the tonic, and
 * contains the scale's tritone, the only interval that singles out one key signature.
 */
function keyMelody(rng: Rng, mode: KeyMode): MelodyNote[] {
  const tritone = mode === 'major' ? [4, 7] : [2, 6]
  const slots = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11]
  for (;;) {
    const steps: Step[] = [rng.pick([1, 3, 5])]
    while (steps.length < slots.length) {
      const move = rng.pick([-2, -1, -1, -1, 1, 1, 1, 2])
      const next = steps.at(-1)! + move
      if (next >= 0 && next <= 8) steps.push(next)
    }
    const degrees = steps.map((s) => ((s + 6) % 7) + 1)
    const approachesHome = steps.at(-1) === 2 || steps.at(-1) === 0
    if (!approachesHome || !tritone.every((d) => degrees.includes(d))) continue
    return [
      ...steps.map((step, i) => ({ step, beat: slots[i]!, durationBeats: slots[i] === 6 ? 2 : 1 })),
      { step: 1, beat: 12, durationBeats: 4 },
    ]
  }
}

export function makeKeyPrompt(seed: string, level: KeyLevel): KeyPrompt {
  const rng = createRng(seed)
  const reach = KEY_REACH[level]
  const position = rng.int(-reach, level === 3 ? 5 : reach)
  const mode: KeyMode = rng.chance(0.5) ? 'minor' : 'major'
  const major = (((position * 7) % 12) + 12) % 12
  const key = { mode, tonic: mode === 'major' ? major : (major + 9) % 12 }
  const bpm = rng.int(92, 116)
  const melody = keyMelody(rng, mode)
  return { skill: 'key', id: seed, key, melody, bpm, difficulty: melodyDifficulty(melody, mode, bpm) }
}

// ---------------------------------------------------------------- Rhythm

const RHYTHM_BPM: Record<MeterFeel, readonly (readonly [number, number])[]> = {
  simple: [[72, 112], [60, 92], [60, 88]],
  compound: [[56, 84], [50, 70], [50, 70]],
}

export function makeRhythmPrompt(
  seed: string,
  level: RhythmLevel,
  feel: MeterFeel | 'mixed' = 'mixed',
): RhythmPrompt {
  const rng = createRng(seed)
  const chosen = feel === 'mixed' ? rng.pick(['simple', 'compound'] as const) : feel
  const bpm = rng.int(...(RHYTHM_BPM[chosen][level - 1]! as [number, number]))
  const pattern = generateRhythm(rng, chosen, level)
  const onsets = onsetBeats(pattern)
  return {
    skill: 'rhythm',
    id: seed,
    pattern,
    onsets,
    bpm,
    minIoiMs: (minIoiBeats(onsets) * 60_000) / bpm,
    difficulty: computeDifficulty({
      noteRangeSemitones: 0,
      chromaticism: 0,
      onsetsPerBeat: onsets.length / pattern.cells.length,
      bpm,
    }),
  }
}

// ---------------------------------------------------------------- Sequence

interface TierRules {
  length: readonly [number, number]
  choices: readonly Step[]
  /** Allowed moves between neighbours, in steps. */
  moves: readonly number[]
  modes: readonly KeyMode[]
  bpm: readonly [number, number]
}

const TIERS: Record<SequenceTier, TierRules> = {
  0: { length: [3, 5], choices: [1, 2, 3, 4, 5, 6, 7, 8], moves: [-4, -3, -2, -1, 0, 1, 2, 3, 4], modes: ['major'], bpm: [66, 80] },
  1: { length: [3, 4], choices: [1, 3, 5], moves: [-4, -2, 0, 2, 4], modes: ['major'], bpm: [66, 80] },
  2: { length: [4, 5], choices: [1, 2, 3, 4, 5], moves: [-2, -1, -1, 0, 1, 1, 2], modes: ['major', 'minor'], bpm: [70, 88] },
  3: { length: [5, 6], choices: [1, 2, 3, 4, 5, 6, 7, 8], moves: [-4, -3, -2, -1, -1, 1, 1, 2, 3, 4], modes: ['major', 'minor'], bpm: [76, 96] },
}

/** Quarters with one pair of eighths in longer tunes, so weak-beat notes exist to hide. */
function sequenceRhythm(rng: Rng, length: number): { beat: number; durationBeats: number }[] {
  const eighthsAt = length >= 5 ? rng.int(1, length - 3) : -1
  let beat = 0
  return Array.from({ length }, (_, i) => {
    const short = i === eighthsAt || i === eighthsAt + 1
    const durationBeats = i === length - 1 ? 2 : short && eighthsAt >= 0 ? 0.5 : 1
    const note = { beat, durationBeats }
    beat += durationBeats
    return note
  })
}

export function makeSequencePrompt(seed: string, tier: SequenceTier): SequencePrompt {
  const rng = createRng(seed)
  const rules = TIERS[tier]
  const mode = rng.pick(rules.modes)
  const key = { mode, tonic: rng.int(0, 11) }
  const bpm = rng.int(...(rules.bpm as [number, number]))
  const length = rng.int(...(rules.length as [number, number]))

  let steps: Step[]
  do {
    steps = [rng.pick([1, 3, 5].filter((s) => rules.choices.includes(s)))]
    while (steps.length < length) {
      const next = steps.at(-1)! + rng.pick(rules.moves)
      if (rules.choices.includes(next)) steps.push(next)
    }
  } while (new Set(steps).size < 2)

  const rhythm = sequenceRhythm(rng, length)
  const melody = steps.map((step, i) => ({ step, ...rhythm[i]! }))
  return {
    skill: 'sequence',
    id: seed,
    tier,
    key,
    bpm,
    melody,
    steps,
    contour: contourOf(steps),
    strong: melody.map((n) => n.beat % 2 === 0),
    choices: [...rules.choices],
    difficulty: melodyDifficulty(melody, mode, bpm),
  }
}
