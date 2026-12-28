import { computeDifficulty } from './difficulty'
import type { DifficultyScore } from './difficulty'
import { cellById, cellId, generateRhythm, minIoiBeats, onsetBeats } from './rhythm'
import type { MeterFeel, RhythmPattern } from './rhythm'
import { createRng } from './rng'
import type { Rng } from './rng'
import { contourOf, intervalBetween, keyAtPosition, keyName, stepToSemitones } from './theory'
import type { Direction, KeyMode, MusicalKey, Step } from './theory'
import type { AtlasPrompt } from './atlas'
import type { OddPrompt } from './odd'
import type { TunerPrompt } from './tuner'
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
  /** The weak spot this round was built around, if any. */
  focus?: string
}

export interface KeyPrompt extends PromptBase {
  skill: 'key'
  key: MusicalKey
  melody: MelodyNote[]
}

export interface RhythmPrompt extends PromptBase {
  pulse?: boolean
  skill: 'rhythm'
  pattern: RhythmPattern
  onsets: number[]
  /** Densest gap inside the pattern, in ms. Drives the tap tolerances. */
  minIoiMs: number
}

export interface SequencePrompt extends PromptBase {
  missing?: number
  memory?: boolean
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

/** Rounds made from a fixed library can't be built around a weak spot. */
export type Prompt = KeyPrompt | RhythmPrompt | SequencePrompt | UnmaskPrompt | AtlasPrompt | TunerPrompt | OddPrompt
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

/** The key with this name, if the level uses it. */
export function keyAtLevel(name: string, level: KeyLevel): MusicalKey | null {
  const reach = KEY_REACH[level]
  for (let position = -reach; position <= reach; position++) {
    for (const mode of ['major', 'minor'] as const) {
      const key = keyAtPosition(position, mode)
      if (keyName(key) === name) return key
    }
  }
  return null
}

export function makeKeyPrompt(seed: string, level: KeyLevel, focus?: string): KeyPrompt {
  const rng = createRng(seed)
  const reach = KEY_REACH[level]
  const position = rng.int(-reach, level === 3 ? 5 : reach)
  const drawn = keyAtPosition(position, rng.chance(0.5) ? 'minor' : 'major')
  const wanted = focus === undefined ? null : keyAtLevel(focus, level)
  const key = wanted ?? drawn
  const { mode } = key
  const bpm = rng.int(92, 116)
  const melody = keyMelody(rng, mode)
  return {
    skill: 'key', id: seed, key, melody, bpm,
    difficulty: melodyDifficulty(melody, mode, bpm),
    ...(wanted && { focus }),
  }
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
  focus?: string,
  pulse = false,
): RhythmPrompt {
  const rng = createRng(seed)
  const drawn = feel === 'mixed' ? rng.pick(['simple', 'compound'] as const) : feel
  const found = focus === undefined ? null : cellById(focus, level)
  const wanted = found && (feel === 'mixed' || feel === found.feel) ? found : null
  const chosen = wanted?.feel ?? drawn
  const bpm = rng.int(...(RHYTHM_BPM[chosen][level - 1]! as [number, number]))
  const pattern: RhythmPattern = pulse
    ? { feel: 'simple', bars: 2, cells: Array.from({ length: 8 }, () => [0]) }
    : generateRhythm(rng, chosen, level)
  if (wanted && !pattern.cells.some((c) => c.length > 0 && cellId(chosen, c) === focus)) {
    // Never the first beat: the pattern must start with a sound.
    pattern.cells[rng.int(1, pattern.cells.length - 1)] = wanted.cell
  }
  const onsets = onsetBeats(pattern)
  return {
    skill: 'rhythm',
    ...(pulse && { pulse }),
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
    ...(wanted && { focus }),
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

/** The modes in which a tier can contain this interval. Shape rounds don't test intervals. */
export function modesWithInterval(interval: string, tier: SequenceTier): KeyMode[] {
  if (tier === 0) return []
  const { modes, choices, moves } = TIERS[tier]
  return modes.filter((mode) =>
    choices.some((from) =>
      moves.some((m) => choices.includes(from + m) && intervalBetween(from, from + m, mode) === interval),
    ),
  )
}

export function makeSequencePrompt(seed: string, tier: SequenceTier, focus?: string, memoryLength?: number): SequencePrompt {
  const rng = createRng(seed)
  const rules = TIERS[tier]
  const drawn = rng.pick(rules.modes)
  const wantedModes = focus === undefined ? [] : modesWithInterval(focus, tier)
  const wanted = wantedModes.length > 0
  const mode = !wanted || wantedModes.includes(drawn) ? drawn : rng.pick(wantedModes)
  const key = { mode, tonic: rng.int(0, 11) }
  const bpm = rng.int(...(rules.bpm as [number, number]))
  const length = memoryLength === undefined ? rng.int(...(rules.length as [number, number])) : 8

  let steps: Step[]
  do {
    steps = [rng.pick([1, 3, 5].filter((s) => rules.choices.includes(s)))]
    while (steps.length < length) {
      const next = steps.at(-1)! + rng.pick(rules.moves)
      if (rules.choices.includes(next)) steps.push(next)
    }
  } while (
    new Set(steps).size < 2 ||
    (wanted && !steps.some((s, i) => i > 0 && intervalBetween(steps[i - 1]!, s, mode) === focus))
  )

  if (memoryLength !== undefined) steps = steps.slice(0, memoryLength)
  const rhythm = memoryLength === undefined ? sequenceRhythm(rng, length)
    : steps.map((_, beat) => ({ beat, durationBeats: 1 }))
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
    ...(wanted && { focus }),
  }
}
