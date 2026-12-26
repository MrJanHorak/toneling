/** Pitch class: 0 = C … 11 = B. */
export type PitchClass = number
export type KeyMode = 'major' | 'minor'
export interface MusicalKey {
  tonic: PitchClass
  mode: KeyMode
}

/**
 * A diatonic step inside a key: 1 = do, 2 = re … 7 = ti, 8 = do an octave up,
 * 0 = ti below. Unlike a bare degree it keeps the octave, so contour is unambiguous.
 */
export type Step = number
/** Melodic direction between two neighbouring notes. */
export type Direction = 1 | 0 | -1

export type PitchLabelSystem = 'solfege' | 'degrees' | 'names'

export const mod = (n: number, m: number) => ((n % m) + m) % m

const SCALE: Record<KeyMode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
}

const MAJOR_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const MINOR_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']

// Tonic-anchored ("do-based") solfege, so do is always home, in minor too.
const SOLFEGE: Record<KeyMode, readonly string[]> = {
  major: ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'],
  minor: ['do', 're', 'me', 'fa', 'sol', 'le', 'te'],
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11]

export const degreeOf = (step: Step) => mod(step - 1, 7) + 1
export const octaveOf = (step: Step) => Math.floor((step - 1) / 7)

export function stepToSemitones(step: Step, mode: KeyMode): number {
  return SCALE[mode][degreeOf(step) - 1]! + 12 * octaveOf(step)
}

/** MIDI number of the tonic, placed in the octave from G3 up to F♯4 (phone-speaker friendly). */
export function tonicMidi(tonic: PitchClass): number {
  const midi = 60 + mod(tonic, 12)
  return midi >= 67 ? midi - 12 : midi
}

export const stepToMidi = (step: Step, key: MusicalKey) =>
  tonicMidi(key.tonic) + stepToSemitones(step, key.mode)

// ---------------------------------------------------------------- Circle of fifths

/** Wheel index (0 = C/Am at the top, clockwise = sharper) of a key's signature. */
export function fifthsPosition({ tonic, mode }: MusicalKey): number {
  const relativeMajor = mode === 'minor' ? tonic + 3 : tonic
  return mod(relativeMajor * 7, 12)
}

export function keyAtPosition(position: number, mode: KeyMode): MusicalKey {
  const major = mod(position * 7, 12)
  return { mode, tonic: mode === 'major' ? major : mod(major - 3, 12) }
}

/** Signed fifths from the true key to the guess, -5..6. Positive = the guess is too sharp. */
export function signedFifths(guess: MusicalKey, truth: MusicalKey): number {
  const d = mod(fifthsPosition(guess) - fifthsPosition(truth), 12)
  return d > 6 ? d - 12 : d
}

export const sameKey = (a: MusicalKey, b: MusicalKey) =>
  mod(a.tonic, 12) === mod(b.tonic, 12) && a.mode === b.mode

// ---------------------------------------------------------------- Names

export const tonicName = ({ tonic, mode }: MusicalKey) =>
  (mode === 'major' ? MAJOR_NAMES : MINOR_NAMES)[mod(tonic, 12)]!

export const keyName = (key: MusicalKey) => `${tonicName(key)} ${key.mode}`

/** Correctly spelled note name of a scale degree (e.g. degree 7 of F♯ major is E♯). */
export function noteName(step: Step, key: MusicalKey): string {
  const tonicLetter = LETTERS.indexOf(tonicName(key)[0]!)
  const letter = mod(tonicLetter + degreeOf(step) - 1, 7)
  const pc = mod(key.tonic + stepToSemitones(step, key.mode), 12)
  const accidental = mod(pc - LETTER_PC[letter]! + 6, 12) - 6
  const symbol = accidental > 0 ? '♯'.repeat(accidental) : '♭'.repeat(-accidental)
  return LETTERS[letter]! + symbol
}

export function stepLabel(step: Step, key: MusicalKey, system: PitchLabelSystem): string {
  const high = octaveOf(step) > 0 ? '′' : octaveOf(step) < 0 ? '‚' : ''
  switch (system) {
    case 'solfege':
      return SOLFEGE[key.mode][degreeOf(step) - 1]! + high
    case 'degrees':
      return `${degreeOf(step)}${high}`
    case 'names':
      return noteName(step, key) + high
  }
}

// ---------------------------------------------------------------- Intervals

const INTERVALS = [
  'repeated note', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'tritone',
  'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave',
]

/** Name of a melodic step or leap of up to an octave, e.g. "minor 3rd down". */
export const intervalName = (semitones: number) =>
  INTERVALS[Math.abs(semitones)]! + (semitones > 0 ? ' up' : semitones < 0 ? ' down' : '')

export const intervalBetween = (from: Step, to: Step, mode: KeyMode) =>
  intervalName(stepToSemitones(to, mode) - stepToSemitones(from, mode))

// ---------------------------------------------------------------- Contour

export const contourOf = (steps: readonly Step[]): Direction[] =>
  steps.slice(1).map((s, i) => Math.sign(s - steps[i]!) as Direction)
