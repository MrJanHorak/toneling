import type { Score, ScoreEvent } from '../audio/types'
import { mod } from '../game/theory'
import type { KeyMode } from '../game/theory'
import type { Band } from './band'

/** A melody from scripts/import_tunes.py: one 8-bar strain, notes as [midi | null, ticks]. */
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

const TICKS = 192
const BARS = 8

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

/** Home chords get a head start, and the phrase must leave home before it returns. */
function placeBonus(mode: KeyMode, degree: number, bar: number): number {
  const dominant = degree === 5 || (mode === 'minor' && degree === 7)
  if (bar === BARS - 1) return degree === 1 ? 100 : 0
  if (bar === 0) return degree === 1 ? 2 : 0
  if (bar === BARS - 2) return dominant ? 1.6 : 0
  if (bar === 3) return dominant ? 0.7 : 0
  return degree === 1 || degree === 4 || dominant ? 0.25 : 0
}

/** Picks one chord per bar: the path that best fits the melody notes (Viterbi). */
export function harmonize(tune: Tune): number[] {
  const chords = CHORDS[tune.mode]
  const fit = Array.from({ length: BARS }, () => chords.map(() => 0))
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
  let best = chords.map((c, i) => ({ score: fit[0]![i]! + placeBonus(tune.mode, c.degree, 0), path: [i] }))
  for (let bar = 1; bar < BARS; bar++) {
    best = chords.map((c, i) => {
      const from = best
        .map((b, j) => ({ ...b, score: b.score - (i === j ? 0.6 : 0) }))
        .reduce((a, b) => (b.score > a.score ? b : a))
      return {
        score: from.score + fit[bar]![i]! + placeBonus(tune.mode, c.degree, bar),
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

/** Turns a tune and a drum loop into a four-stem score that loops seamlessly. */
export function arrange(tune: Tune, groove: Groove, bpm: number, band: Band): Score {
  const { beatsPerBar, keyTonic } = tune
  const lengthBeats = BARS * beatsPerBar
  const events: ScoreEvent[] = []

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

  const comping = groove.id === 'reggae' ? REGGAE : COMPING[groove.feel]
  let voicing: number[] | null = null
  harmonize(tune).forEach((degree, bar) => {
    const chord = CHORDS[tune.mode].find((c) => c.degree === degree)!
    const at = bar * beatsPerBar
    voicing = voice(chord, keyTonic, voicing)
    const strums = SUSTAINED.has(band.harmony) ? ([[0, beatsPerBar, 0.5]] as const) : comping
    for (const [beat, durationBeats, velocity] of strums) {
      events.push({ beat: at + beat, durationBeats, voice: 'harmony', midi: voicing, velocity })
    }
    const root = 33 + mod(keyTonic + chord.pitches[0]! - 33, 12)
    const hits = bassHits(groove, bar, beatsPerBar)
    hits.forEach((beat, i) => {
      // Root first, then the fifth: the bass alone already names the chord.
      const midi = i % 2 === 0 ? root : root + 7
      const durationBeats = Math.min(1, (hits[i + 1] ?? beatsPerBar) - beat)
      events.push({ beat: at + beat, durationBeats, voice: 'bass', midi: [midi], velocity: i === 0 ? 0.8 : 0.65 })
    })
  })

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

