import type { Score } from '../audio/types'
import { createRng } from './rng'

export const FIVE_COUNT = 1200
export const PIANO = Array.from({ length: 88 }, (_, i) => i + 21)
export const pitchName = (midi: number) =>
  ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][midi % 12]! + (Math.floor(midi / 12) - 1)

export function isFive(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 5 && value.every(x => Number.isInteger(x) && x >= 21 && x <= 108)
}

// Stable puzzle numbers are part of shared links. Alternate stepwise phrases,
// broken chords and unrestricted intervals. Generate the bank only on first use.
const bank: number[][] = []
const seen = new Set<string>()
export function pitchPuzzle(index: number): number[] {
  if (!Number.isInteger(index) || index < 0 || index >= FIVE_COUNT) throw Error('Unknown puzzle')
  while (bank.length <= index) {
    const i = bank.length
    const rng = createRng('pitch-five-v1:' + i)
    let notes: number[]
    do {
      if (i % 3 === 2) {
        notes = Array.from({ length: 5 }, () => rng.int(21, 108))
      } else {
        const root = rng.int(38, 75)
        const scale = rng.chance(.5) ? [0, 2, 4, 5, 7, 9, 11, 12] : [0, 2, 3, 5, 7, 8, 10, 12]
        let step = rng.int(0, 6)
        notes = Array.from({ length: 5 }, () => {
          const note = root + (i % 3 ? rng.pick([0, scale[2]!, 7, scale[6]!, 12, 19]) : scale[step]!)
          const next = step + rng.pick([-2, -1, -1, 1, 1, 2])
          step = next < 0 || next > 7 ? 2 * step - next : next
          return note
        })
      }
    } while (seen.has(notes.join()) || new Set(notes).size < 3 || notes.some((x, j) => x === notes[j - 1]))
    seen.add(notes.join())
    bank.push(notes)
  }
  return [...bank[index]!]
}

export const puzzleStyle = (index: number) => ['Melodic', 'Broken chords', 'Wide jumps'][index % 3]!
export const puzzleCode = (index: number) => '1.pfive' + index + '.sfivex1.Pitch%20Five%20' + (index + 1)
export function dailyPuzzle(day: string) {
  // 397 is coprime to 1200, so every puzzle appears before the cycle repeats.
  return ((Date.parse(day) / 86400000 * 397) % FIVE_COUNT + FIVE_COUNT) % FIVE_COUNT
}

export function puzzleIndex(seed: string, offset: number) {
  const start = /^pfive[0-9]{1,4}$/.test(seed) ? Number(seed.slice(5)) : createRng('five:' + seed).int(0, FIVE_COUNT - 1)
  return (start + offset) % FIVE_COUNT
}

export const clues = {
  exact: { symbol: '✓', text: 'Exact match', color: 'bg-good text-ink', emoji: '🟩' },
  move: { symbol: '↔', text: 'Right key, move it', color: 'bg-key text-ink', emoji: '🟨' },
  octave: { symbol: '↕', text: 'Right spot, change octave', color: 'bg-tuner text-ink', emoji: '🟦' },
  both: { symbol: '✥', text: 'Move and change octave', color: 'bg-odd text-ink', emoji: '🟪' },
  miss: { symbol: '×', text: 'No match left', color: 'bg-line text-cream', emoji: '⬛' },
} as const
export type Clue = keyof typeof clues

export function sharePitchFive(answer: number[], history: number[][], solved: boolean, url?: string): string {
  const header = `Toneling Pitch Five · ${solved ? history.length : 'X'}/5`
  const rows = history.map(row => markFive(answer, row).map(clue => clues[clue].emoji).join(''))
  return [header, ...rows, ...(url ? [url] : [])].join('\n')
}

export function markFive(answer: number[], guess: number[]): Clue[] {
  if (!isFive(answer) || !isFive(guess)) throw Error('Expected five piano keys')
  const marks: Clue[] = guess.map(() => 'miss')
  const used = new Set<number>()
  // Each target can be spent once. Exact keys take priority over octave matches.
  for (const clue of ['exact', 'move', 'octave', 'both'] as const) {
    guess.forEach((note, i) => {
      if (marks[i] !== 'miss') return
      const hit = answer.findIndex((key, j) => !used.has(j)
        && (clue === 'exact' || clue === 'octave' ? i === j : i !== j)
        && (clue === 'exact' || clue === 'move' ? note === key : note % 12 === key % 12))
      if (hit >= 0) {
        used.add(hit)
        marks[i] = clue
      }
    })
  }
  return marks
}

export function fiveScore(pitches: number[]): Score {
  return { bpm: 104, lengthBeats: pitches.length,
    events: pitches.map((note, beat) => ({ beat, durationBeats: .84, voice: 'melody', midi: [note] })) }
}
