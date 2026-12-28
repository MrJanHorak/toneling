import { INSTRUMENTS } from '../content/band'
import type { Melody } from '../content/band'
import { cellsAtLevel, generateRhythm } from './rhythm'
import type { BeatCell, MeterFeel } from './rhythm'
import { createRng } from './rng'
import type { Rng } from './rng'
import { keyName } from './theory'
import type { KeyMode, MusicalKey, Step } from './theory'

/** What the odd clip differs in. */
export type OddKind = 'sound' | 'chord' | 'rhythm' | 'tune'

export type OddClip =
  | { kind: 'sound'; lead: Melody; key: MusicalKey; steps: readonly Step[] }
  | { kind: 'chord'; key: MusicalKey }
  | { kind: 'rhythm'; feel: MeterFeel; cells: readonly BeatCell[] }
  | { kind: 'tune'; key: MusicalKey; steps: readonly Step[] }

export interface OddPrompt {
  quiz?: { labels: string[]; answer: number; triad?: number[] }
  skill: 'odd'
  /** The seed: regenerating from it gives the identical prompt. */
  id: string
  kind: OddKind
  bpm: number
  /** Lengths for a creator's tune; generated odd-one-out rounds use equal notes. */
  lengths?: readonly number[]
  rests?: readonly number[]
  clips: readonly OddClip[]
  /** Index of the one that doesn't match. */
  odd: number
  /** Shown after the first and the second wrong pick: each says more about where to listen. */
  hints: readonly [string, string]
  /** The difference, for the reveal. */
  why: string
}

export const ODD_CLIPS = 5
/** Points for finding it at the first, second and third pick. */
export const ODD_POINTS = [1000, 600, 300] as const

/** Leads that are close enough to be worth telling apart. */
const LOOKALIKES: readonly (readonly [Melody, Melody])[] = [
  ['flute', 'clarinet'], ['accordion', 'harmonica'], ['banjo', 'guitar'], ['fiddle', 'accordion'],
  ['koto', 'banjo'], ['trumpet', 'clarinet'], ['dulcimer', 'guitar'], ['fiddle', 'harmonica'],
]
const leadName = (lead: Melody) => INSTRUMENTS[lead].name.toLowerCase()

const shuffled = <T,>(rng: Rng, items: readonly T[]): T[] => {
  const rest = [...items]
  const out: T[] = []
  while (rest.length > 0) out.push(...rest.splice(rng.int(0, rest.length - 1), 1))
  return out
}
const TONICS = Array.from({ length: 12 }, (_, i) => i)

/** A short tune that starts on the home chord and closes on home. */
function motif(rng: Rng, length: number): Step[] {
  for (;;) {
    const steps: Step[] = [rng.pick([1, 3, 5])]
    while (steps.length < length - 1) {
      const next = steps.at(-1)! + rng.pick([-2, -1, -1, 1, 1, 2])
      if (next >= 1 && next <= 8) steps.push(next)
    }
    if (Math.abs(steps.at(-1)! - 1) <= 2 && steps.at(-1) !== 1) return [...steps, 1]
  }
}

type Parts = Pick<OddPrompt, 'clips' | 'hints' | 'why'>
const MAKE: Record<OddKind, (rng: Rng, odd: number) => Parts> = {
  sound(rng, odd) {
    const [common, stray] = shuffled(rng, rng.pick(LOOKALIKES)) as [Melody, Melody]
    const key: MusicalKey = { tonic: rng.pick(TONICS), mode: 'major' }
    const steps = motif(rng, 4)
    return {
      clips: Array.from({ length: ODD_CLIPS }, (_, i) => ({ kind: 'sound', lead: i === odd ? stray : common, key, steps })),
      hints: [
        'The notes are the same every time, but one clip has another player. Listen to how each note begins and fades.',
        `Four of them are played on the same instrument. The odd one is ${leadName(stray)}.`,
      ],
      why: `Number ${odd + 1} was ${leadName(stray)}. The others were all ${leadName(common)}.`,
    }
  },
  chord(rng, odd) {
    const [common, stray] = shuffled(rng, ['major', 'minor']) as [KeyMode, KeyMode]
    const roots = shuffled(rng, TONICS)
    const clips = Array.from({ length: ODD_CLIPS }, (_, i): OddClip => ({
      kind: 'chord', key: { tonic: roots[i]!, mode: i === odd ? stray : common },
    }))
    const oddKey = (clips[odd] as { key: MusicalKey }).key
    return {
      clips,
      hints: [
        'Every chord sits at a different height, so ignore that. Four of them share a mood: bright or dark?',
        `The odd one is ${stray}: its middle note is a semitone ${stray === 'minor' ? 'lower, which sounds darker' : 'higher, which sounds brighter'}.`,
      ],
      why: `Number ${odd + 1} was ${keyName(oddKey)}. The other four were ${common} chords.`,
    }
  },
  rhythm(rng, odd) {
    const feel = rng.pick(['simple', 'compound'] as const)
    const cells = generateRhythm(rng, feel, 2).cells.slice(0, 4)
    const at = rng.int(1, 3)
    // Different in the number of notes, so it can be put into words.
    const other = rng.pick(cellsAtLevel(feel, 2).filter((c) => c.length !== cells[at]!.length))
    const more = other.length > cells[at]!.length
    return {
      clips: Array.from({ length: ODD_CLIPS }, (_, i) => ({ kind: 'rhythm', feel, cells: i === odd ? cells.with(at, other) : cells })),
      hints: [
        `Tap your foot with the soft click. The difference is on beat ${at + 1}.`,
        `On beat ${at + 1}, the odd one has ${more ? 'more' : 'fewer'} notes than the others.`,
      ],
      why: `Number ${odd + 1} had ${other.length} ${other.length === 1 ? 'note' : 'notes'} on beat ${at + 1}. The others had ${cells[at]!.length}.`,
    }
  },
  tune(rng, odd) {
    const mode = rng.pick(['major', 'minor'] as const)
    const steps = motif(rng, 6)
    const at = rng.int(1, 4)
    const move = rng.pick([-2, -1, 1, 2].filter((m) => steps[at]! + m >= 0 && steps[at]! + m <= 9))
    const roots = shuffled(rng, TONICS)
    return {
      clips: Array.from({ length: ODD_CLIPS }, (_, i) => ({
        kind: 'tune', key: { tonic: roots[i]!, mode }, steps: i === odd ? steps.with(at, steps[at]! + move) : steps,
      })),
      hints: [
        `It’s the same tune at different heights. Follow its shape: the difference is at note ${at + 1}.`,
        `At note ${at + 1}, the odd one lands ${move > 0 ? 'higher' : 'lower'} than the tune should.`,
      ],
      why: `Number ${odd + 1} went ${Math.abs(move) === 1 ? 'one step' : 'two steps'} too ${move > 0 ? 'high' : 'low'} at note ${at + 1}. The others were one tune in four keys.`,
    }
  },
}

const BPM: Record<OddKind, readonly [number, number]> = {
  sound: [104, 126], chord: [80, 80], rhythm: [80, 100], tune: [108, 132],
}

export function makeOddPrompt(seed: string, kind: OddKind): OddPrompt {
  const rng = createRng(seed)
  const odd = rng.int(0, ODD_CLIPS - 1)
  const bpm = rng.int(...(BPM[kind] as [number, number]))
  return { skill: 'odd', id: seed, kind, bpm, odd, ...MAKE[kind](rng, odd) }
}

/** Assignment variants use the same listening skill and scoring as Odd-Sound-Out. */
export function listeningQuiz(seed: string, chord: boolean): OddPrompt {
  const prompt = makeOddPrompt(seed, chord ? 'chord' : 'tune')
  if (chord) {
    const rng = createRng(seed + ':triad')
    const root = rng.int(54, 65)
    const answer = rng.int(0, 3)
    const triad = [[0,4,7], [0,3,7], [0,3,6], [0,4,8]][answer]!.map(n => root + n)
    return { ...prompt, quiz: { labels: ['Major', 'Minor', 'Diminished', 'Augmented'], answer, triad } }
  }
  const changed = prompt.clips[prompt.odd]!
  const original = prompt.clips[(prompt.odd + 1) % prompt.clips.length]!
  if (changed.kind !== 'tune' || original.kind !== 'tune') throw Error('Expected two melodies')
  const answer = changed.steps.findIndex((step, i) => step !== original.steps[i])
  return {
    ...prompt, clips: [original, { ...changed, key: original.key }],
    quiz: { labels: original.steps.map((_, i) => 'Note ' + (i + 1)), answer },
  }
}
