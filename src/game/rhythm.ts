import type { Rng } from './rng'
import type { RhythmScore } from './scoring'

/** Simple: the beat splits in 2 and 4 (4/4). Compound: it splits in 3 and 6 (6/8). */
export type MeterFeel = 'simple' | 'compound'
export type SyllableSystem = 'takadimi' | 'counting' | 'gordon' | 'off'

/** Which sixteenth-grid slots of one beat are struck, e.g. [0, 2] = two eighths in 4/4. */
export type BeatCell = readonly number[]

export interface RhythmPattern {
  feel: MeterFeel
  bars: 1 | 2
  /** One cell per felt beat: 4 per bar in 4/4, 2 per bar (dotted quarters) in 6/8. */
  cells: BeatCell[]
}

export const METER = {
  simple: { label: '4/4', slotsPerBeat: 4, beatsPerBar: 4 },
  compound: { label: '6/8', slotsPerBeat: 6, beatsPerBar: 2 },
} as const

const TAKADIMI = {
  simple: ['ta', 'ka', 'di', 'mi'],
  compound: ['ta', 'va', 'ki', 'di', 'da', 'ma'],
} as const
const GORDON = {
  simple: ['du', 'ta', 'de', 'ta'],
  compound: ['du', 'ta', 'da', 'ta', 'di', 'ta'],
} as const

export function syllable(
  system: SyllableSystem,
  feel: MeterFeel,
  beatIndex: number,
  slot: number,
): string {
  switch (system) {
    case 'off':
      return ''
    case 'takadimi':
      return TAKADIMI[feel][slot]!
    case 'gordon':
      return GORDON[feel][slot]!
    case 'counting': {
      const beatInBar = beatIndex % METER[feel].beatsPerBar
      if (feel === 'simple') return [`${beatInBar + 1}`, 'e', '&', 'a'][slot]!
      // 6/8 counts eighths 1-6, with "&" on the sixteenths between them.
      return slot % 2 === 0 ? `${beatInBar * 3 + slot / 2 + 1}` : '&'
    }
  }
}

/** Stable name of a subdivision for progress tracking, e.g. "4/4 ta-ka-di-mi". */
export const cellId = (feel: MeterFeel, cell: BeatCell) =>
  `${METER[feel].label} ${cell.map((slot) => TAKADIMI[feel][slot]).join('-')}`

/** Onset positions in beats from the start of the pattern. */
export const onsetBeats = (p: RhythmPattern): number[] =>
  p.cells.flatMap((cell, beat) => cell.map((slot) => beat + slot / METER[p.feel].slotsPerBeat))

export function minIoiBeats(onsets: readonly number[]): number {
  let min = Infinity
  for (let i = 1; i < onsets.length; i++) min = Math.min(min, onsets[i]! - onsets[i - 1]!)
  return min
}

/** Cells each level introduces. A level draws on its own cells and all easier ones. */
const VOCABULARY: Record<MeterFeel, readonly (readonly BeatCell[])[]> = {
  simple: [
    [[0], [0, 2]],
    [[0, 1, 2, 3], [0, 2, 3], [0, 1, 2]],
    [[0, 3], [0, 1, 3], [2], []],
  ],
  compound: [
    [[0], [0, 2, 4]],
    [[0, 4], [0, 1, 2, 3, 4, 5], [0, 2, 3, 4]],
    [[0, 3, 4], [0, 2], [2, 4], []],
  ],
}

/** Finds a subdivision by its id among the cells of a level, or null if it isn't used there. */
export function cellById(id: string, level: 1 | 2 | 3): { feel: MeterFeel; cell: BeatCell } | null {
  for (const feel of ['simple', 'compound'] as const) {
    const cell = cellsAtLevel(feel, level).find((c) => cellId(feel, c) === id)
    if (cell) return { feel, cell }
  }
  return null
}

/** Every subdivision with a sound in it that a level draws on. */
export const cellsAtLevel = (feel: MeterFeel, level: 1 | 2 | 3): BeatCell[] =>
  VOCABULARY[feel].slice(0, level).flat().filter((c) => c.length > 0)

export function generateRhythm(rng: Rng, feel: MeterFeel, level: 1 | 2 | 3): RhythmPattern {
  const bars = feel === 'compound' || rng.chance(0.4) ? 2 : 1
  const beats = bars * METER[feel].beatsPerBar
  const fresh = VOCABULARY[feel][level - 1]!
  const familiar = cellsAtLevel(feel, level)

  // The first beat always sounds, so the pattern has a clear start.
  const cells: BeatCell[] = [rng.pick(familiar.filter((c) => c[0] === 0))]
  while (cells.length < beats) {
    const previousEmpty = cells.at(-1)!.length === 0
    const cell = rng.pick(rng.chance(0.5) ? fresh : familiar)
    if (cell.length === 0 && previousEmpty) continue
    cells.push(cell)
  }
  // Guarantee the level's new material, and that it isn't one cell on repeat.
  const isFresh = (c: BeatCell) => fresh.includes(c)
  if (!cells.some(isFresh)) cells[beats - 2] = rng.pick(fresh)
  if (cells.every((c) => c === cells[0])) {
    cells[beats - 1] = rng.pick(familiar.filter((c) => c !== cells[0]))
  }
  return { feel, bars, cells }
}

/**
 * Which subdivisions went right, for weak-spot tracking. A tap too many counts against the
 * beat it fell in, so mashing the pad never clears one.
 */
export function testedCells(
  { feel, cells }: RhythmPattern,
  { taps, extraTapsMs, windows }: Pick<RhythmScore, 'taps' | 'extraTapsMs' | 'windows'>,
  beatMs: number,
) {
  const crowded = new Set(extraTapsMs.map((ms) => Math.floor((ms + windows.miss) / beatMs)))
  let note = 0
  return cells.flatMap((cell, beat) => {
    const own = taps.slice(note, (note += cell.length))
    if (cell.length === 0) return []
    return [{
      kind: 'subdivision' as const,
      id: cellId(feel, cell),
      missed: crowded.has(beat) || own.some((t) => t.grade === 'miss' || t.grade === 'loose'),
    }]
  })
}

/**
 * Keeps the taps that belong to the pattern: people tap along with the count-in and often
 * add the downbeat after the end, and neither should count as a mistake.
 */
export function tapsInPattern(
  tapsMs: readonly number[],
  { latencyMs, beatMs, beats, lastOnsetMs, missMs }: {
    latencyMs: number
    beatMs: number
    beats: number
    lastOnsetMs: number
    missMs: number
  },
): number[] {
  const from = -beatMs / 2
  const to = Math.max(lastOnsetMs + missMs, (beats - 0.25) * beatMs)
  return tapsMs.filter((t) => t - latencyMs >= from && t - latencyMs <= to)
}
