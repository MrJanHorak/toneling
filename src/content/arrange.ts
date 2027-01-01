import type { Score, ScoreEvent } from '../audio/types'
import { mod } from '../game/theory'
import type { KeyMode } from '../game/theory'
import type { Band } from './band'

/** A melody, from scripts/import_tunes.py or atlas.ts. Notes are [midi | null, ticks]. */
export interface Tune {
  id: string
  title: string
  book: string
  year: number
  originCountryIso: string
  regionLabel: string
  kind: string
  transcriber: string
  meter: string
  beatsPerBar: number
  keyTonic: number
  mode: KeyMode
  notes: (readonly [number | null, number])[]
}

/** A drum loop from scripts/import_grooves.py: hits as [tick, GM drum note, velocity]. */
export interface Groove {
  id: string
  style: string
  feel: 'simple' | 'compound' | 'triple'
  bpm: number
  beats: number
  file: string
  hits: (readonly [number, number, number])[]
}

/** How the chords are played. `none` leaves the melody alone, `drone` holds the home note and its fifth. */
export type Backing = 'comp' | 'drone' | 'none'

const TICKS = 192

export const barCount = ({ notes, beatsPerBar }: Pick<Tune, 'notes' | 'beatsPerBar'>) =>
  Math.round(notes.reduce((sum, [, ticks]) => sum + ticks, 0) / TICKS / beatsPerBar)

/** Diatonic triads by scale degree. Diminished ones are left out. */
const CHORDS: Record<KeyMode, readonly { degree: number; pitches: readonly number[] }[]> = {
  major: [
    { degree: 1, pitches: [0, 4, 7] },
    { degree: 2, pitches: [2, 5, 9] },
    { degree: 4, pitches: [5, 9, 0] },
    { degree: 5, pitches: [7, 11, 2] },
    { degree: 6, pitches: [9, 0, 4] },
  ],
  minor: [
    { degree: 1, pitches: [0, 3, 7] },
    { degree: 3, pitches: [3, 7, 10] },
    { degree: 4, pitches: [5, 8, 0] },
    { degree: 5, pitches: [7, 10, 2] },
    { degree: 6, pitches: [8, 0, 3] },
    { degree: 7, pitches: [10, 2, 5] },
  ],
}
type Chord = (typeof CHORDS)[KeyMode][number]

const chordsOf = (mode: KeyMode, raisedSeventh: boolean): readonly Chord[] =>
  mode === 'minor' && raisedSeventh
    ? CHORDS.minor.map((c) => (c.degree === 5 ? { ...c, pitches: [7, 11, 2] } : c))
    : CHORDS[mode]

/** Home chords get a head start, and the phrase must leave home before it returns. */
function placeBonus(mode: KeyMode, degree: number, bar: number, bars: number): number {
  const dominant = degree === 5 || (mode === 'minor' && degree === 7)
  if (bar === bars - 1) return degree === 1 ? 100 : 0
  if (bar === 0) return degree === 1 ? 2 : 0
  if (bar === bars - 2) return dominant ? 1.6 : 0
  if (bar === 3) return dominant ? 0.7 : 0
  return degree === 1 || degree === 4 || dominant ? 0.25 : 0
}

/** Picks one chord per bar: the path that best fits the melody notes (Viterbi). */
export function harmonize(tune: Tune, raisedSeventh = false): number[] {
  const chords = chordsOf(tune.mode, raisedSeventh)
  const bars = barCount(tune)
  const fit = Array.from({ length: bars }, () => chords.map(() => 0))
  let tick = 0
  for (const [midi, ticks] of tune.notes) {
    const beat = tick / TICKS
    const bar = Math.floor(beat / tune.beatsPerBar)
    if (midi !== null) {
      const weight = (ticks / TICKS) * (Number.isInteger(beat) ? 2 : 1)
      const pitch = mod(midi - tune.keyTonic, 12)
      chords.forEach((c, i) => (fit[bar]![i]! += c.pitches.includes(pitch) ? weight : -0.5 * weight))
    }
    tick += ticks
  }
  let best = chords.map((c, i) => ({ score: fit[0]![i]! + placeBonus(tune.mode, c.degree, 0, bars), path: [i] }))
  for (let bar = 1; bar < bars; bar++) {
    best = chords.map((c, i) => {
      const from = best
        .map((b, j) => ({ ...b, score: b.score - (i === j ? 0.6 : 0) }))
        .reduce((a, b) => (b.score > a.score ? b : a))
      return {
        score: from.score + fit[bar]![i]! + placeBonus(tune.mode, c.degree, bar, bars),
        path: [...from.path, i],
      }
    })
  }
  return best.reduce((a, b) => (b.score > a.score ? b : a)).path.map((i) => chords[i]!.degree)
}

/** Close-position triad between G3 and F#4 or so, moving as little as possible. */
function voice(chord: Chord, tonic: number, previous: readonly number[] | null): number[] {
  const inversions = [0, 1, 2].map((shift) => {
    const root = 53 + mod(tonic + chord.pitches[shift]! - 53, 12)
    return [0, 1, 2].map((i) => {
      const pitch = tonic + chord.pitches[(shift + i) % 3]!
      return i === 0 ? root : root + mod(pitch - root, 12)
    })
  })
  const target = previous ?? [55, 59, 62]
  const travel = (v: number[]) => v.reduce((sum, n, i) => sum + Math.abs(n - target[i]!), 0)
  return inversions.reduce((a, b) => (travel(b) < travel(a) ? b : a))
}

/** Comping per bar as [beat, length, velocity]. */
const COMPING: Record<Groove['feel'], readonly (readonly [number, number, number])[]> = {
  simple: [[0, 0.7, 0.62], [0.75, 0.25, 0.42], [1.5, 0.45, 0.52]],
  compound: [[0, 0.62, 0.6], [2 / 3, 0.3, 0.42], [1, 0.62, 0.55], [5 / 3, 0.3, 0.42]],
  triple: [[0, 0.9, 0.5], [1, 0.8, 0.56], [2, 0.8, 0.5]],
}
const REGGAE = [[0.5, 0.22, 0.62], [1.5, 0.22, 0.62]] as const
const SUSTAINED = new Set(['organ'])

/** Bass notes follow the kick, at least half a beat apart, always starting on the bar line. */
function bassHits(groove: Groove, bar: number, beatsPerBar: number): number[] {
  const start = (bar * beatsPerBar) % groove.beats
  const kicks = groove.hits
    .filter(([, note]) => note === 36)
    .map(([tick]) => tick / TICKS - start)
    .filter((beat) => beat > 0 && beat < beatsPerBar)
  const hits = [0]
  for (const beat of kicks) if (beat - hits.at(-1)! >= 0.5 && beatsPerBar - beat >= 0.25) hits.push(beat)
  return hits
}

/** One chord per bar for the harmony player, and a bass line underneath. */
function comp(
  tune: Tune, groove: Groove | null, band: Band, degrees: readonly number[], raisedSeventh: boolean,
): ScoreEvent[] {
  const { beatsPerBar, keyTonic } = tune
  const events: ScoreEvent[] = []
  const feel = groove?.feel ?? (tune.meter === '6/8' ? 'compound' : beatsPerBar === 3 ? 'triple' : 'simple')
  const pattern = groove?.id === 'reggae' ? REGGAE : COMPING[feel]
  const patternBeats = feel === 'triple' ? 3 : 2
  let voicing: number[] | null = null
  degrees.forEach((degree, bar) => {
    const chord = chordsOf(tune.mode, raisedSeventh).find((c) => c.degree === degree)!
    const at = bar * beatsPerBar
    voicing = voice(chord, keyTonic, voicing)
    if (SUSTAINED.has(band.harmony)) {
      events.push({ beat: at, durationBeats: beatsPerBar, voice: 'harmony', midi: voicing, velocity: 0.5 })
    } else {
      for (let start = 0; start < beatsPerBar; start += patternBeats) {
        for (const [beat, durationBeats, velocity] of pattern) {
          if (start + beat >= beatsPerBar) continue
          events.push({
            beat: at + start + beat,
            durationBeats: Math.min(durationBeats, beatsPerBar - (start + beat)),
            voice: 'harmony',
            midi: voicing,
            velocity,
          })
        }
      }
    }
    const root = 33 + mod(keyTonic + chord.pitches[0]! - 33, 12)
    const hits = groove ? bassHits(groove, bar, beatsPerBar) : [0]
    hits.forEach((beat, i) => {
      // Root first, then the fifth: the bass alone already names the chord.
      const midi = i % 2 === 0 ? root : root + 7
      const durationBeats = Math.min(1, (hits[i + 1] ?? beatsPerBar) - beat)
      events.push({ beat: at + beat, durationBeats, voice: 'bass', midi: [midi], velocity: i === 0 ? 0.8 : 0.65 })
    })
  })
  return events
}

/** Turns a tune and a drum loop into a score that loops seamlessly. */
export function arrange(
  tune: Tune,
  groove: Groove | null,
  bpm: number,
  band: Band,
  /** `chords` are scale degrees, one per bar, for tunes whose harmony is known. */
  { backing = 'comp', chords, raisedSeventh = false }: {
    backing?: Backing
    chords?: readonly number[]
    /** Makes the fifth chord of a minor key major. */
    raisedSeventh?: boolean
  } = {},
): Score {
  const { beatsPerBar, keyTonic } = tune
  const lengthBeats = barCount(tune) * beatsPerBar
  const events: ScoreEvent[] = []

  if (groove) {
    // Some drummers were recorded far softer than others. Level the loops, keep the accents.
    const loudest = Math.max(...groove.hits.map(([, , velocity]) => velocity))
    for (let start = 0; start < lengthBeats; start += groove.beats) {
      for (const [tick, note, velocity] of groove.hits) {
        const beat = start + tick / TICKS
        if (beat < lengthBeats) {
          events.push({ beat, durationBeats: 0.1, voice: 'drums', midi: [note], velocity: (0.9 * velocity) / loudest })
        }
      }
    }
  }

  if (backing === 'comp') events.push(...comp(tune, groove, band, chords ?? harmonize(tune, raisedSeventh), raisedSeventh))
  if (backing === 'drone') {
    const root = 33 + mod(keyTonic - 33, 12)
    for (let beat = 0; beat < lengthBeats; beat += beatsPerBar) {
      events.push({ beat, durationBeats: beatsPerBar, voice: 'bass', midi: [root], velocity: 0.6 })
      events.push({ beat, durationBeats: beatsPerBar, voice: 'harmony', midi: [root + 12, root + 19], velocity: 0.45 })
    }
  }

  let tick = 0
  for (const [midi, ticks] of tune.notes) {
    const beat = tick / TICKS
    if (midi !== null) {
      const velocity = Number.isInteger(beat) ? 0.8 : 0.68
      events.push({ beat, durationBeats: ticks / TICKS, voice: 'melody', midi: [midi], velocity })
    }
    tick += ticks
  }
  return { bpm, lengthBeats, events, band, loop: true }
}

