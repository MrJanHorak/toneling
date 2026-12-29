import { isFive } from './pitchFive'
import { computeDifficulty } from './difficulty'
import { createRng } from './rng'
import { minIoiBeats, onsetBeats } from './rhythm'
import type { RhythmPrompt, SequencePrompt } from './prompts'
import type { Prompt } from './prompts'
import type { OddPrompt } from './odd'
import { contourOf, stepToSemitones, type MusicalKey } from './theory'

export const MAX_NOTES = 16
export const melodyKeys: MusicalKey[] = Array.from({ length: 24 }, (_, i) => ({
  tonic: i % 12, mode: i < 12 ? 'major' : 'minor',
}))

export type CustomMusic =
  | { kind: 'five'; pitches: number[] }
  | { kind: 'rhythm'; bpm: number; beats: number[] }
  | { kind: 'melody'; bpm: number; notes: number[]; lengths: number[]; scale?: number; rests?: number[] }
  | { kind: 'odd-rhythm'; bpm: number; beats: number[]; changedBeat: number; changedMask: number }
  | { kind: 'odd-melody'; bpm: number; notes: number[]; lengths: number[]; scale?: number; rests?: number[]; changedNote: number; changedStep: number }
  | { kind: 'tempo'; bpm: number; beats: number[] }
  | { kind: 'tuner'; bpm: number; notes: number[]; lengths: number[]; scale?: number; rests?: number[]; offset: number }
  | { kind: 'sing'; bpm: number; notes: number[]; lengths: number[]; scale?: number; rests?: number[] }

export type CreatedPrompt =
  | { skill: 'sequence'; custom: 'five'; id: string; pitches: number[] }
  | { skill: 'rhythm'; custom: 'tempo'; id: string; bpm: number; rhythm: RhythmPrompt }
  | { skill: 'tuner'; custom: 'tuner'; id: string; bpm: number; offset: number; melody: SequencePrompt }
  | { skill: 'sequence'; custom: 'sing'; id: string; bpm: number; melody: SequencePrompt }
export type ChallengePrompt = Prompt | CreatedPrompt

const integer = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max
const beatPattern = (value: unknown): value is number[] =>
  Array.isArray(value) && (value.length === 4 || value.length === 8) && value.every((beat) => integer(beat, 0, 15)) && (value[0] & 1) !== 0
const melody = (notes: unknown, lengths: unknown): notes is number[] =>
  Array.isArray(notes) && notes.length >= 4 && notes.length <= MAX_NOTES && notes.every((note) => integer(note, 1, 8))
  && Array.isArray(lengths) && lengths.length === notes.length && lengths.every((length) => [0.5, 1, 1.5, 2, 3].includes(length))

export function validCustom(value: unknown): value is CustomMusic {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const music = value as Record<string, unknown>
  if (music.kind === 'five') return isFive(music.pitches)
  if (!integer(music.bpm, 60, 160)) return false
  if (music.scale !== undefined && !integer(music.scale, 0, melodyKeys.length - 1)) return false
  if (music.rests !== undefined && (!Array.isArray(music.notes) || !Array.isArray(music.rests)
    || music.rests.length !== music.notes.length - 1 || !music.rests.every(rest => [0, 0.5, 1, 2].includes(rest)))) return false
  switch (music.kind) {
    case 'rhythm': return beatPattern(music.beats)
    case 'tempo': return beatPattern(music.beats)
    case 'melody': return melody(music.notes, music.lengths)
    case 'sing': return melody(music.notes, music.lengths)
    case 'tuner': return melody(music.notes, music.lengths) && integer(music.offset, -500, 500) && Math.abs(music.offset as number) >= 100
    case 'odd-rhythm':
      return beatPattern(music.beats) && integer(music.changedBeat, 0, music.beats.length - 1)
        && integer(music.changedMask, 0, 15) && music.changedMask !== music.beats[music.changedBeat as number]
    case 'odd-melody':
      return melody(music.notes, music.lengths) && integer(music.changedNote, 0, (music.notes as number[]).length - 1)
        && integer(music.changedStep, 1, 8) && music.changedStep !== (music.notes as number[])[music.changedNote as number]
    default: return false
  }
}

export function customPrompt(music: CustomMusic, id: string): RhythmPrompt | SequencePrompt | OddPrompt | CreatedPrompt {
  if (music.kind === 'five') return { skill: 'sequence', custom: 'five', id, pitches: music.pitches }
  const { bpm } = music
  if (music.kind === 'tempo') {
    const rhythm = customPrompt({ ...music, kind: 'rhythm' }, id)
    if (rhythm.skill !== 'rhythm' || 'custom' in rhythm) throw new Error('Invalid rhythm')
    return { skill: 'rhythm', custom: 'tempo', id, bpm, rhythm }
  }
  if (music.kind === 'tuner' || music.kind === 'sing') {
    const melody = customPrompt({ ...music, kind: 'melody' }, id)
    if (melody.skill !== 'sequence' || 'custom' in melody) throw new Error('Invalid melody')
    return music.kind === 'tuner'
      ? { skill: 'tuner', custom: 'tuner', id, bpm, offset: music.offset, melody }
      : { skill: 'sequence', custom: 'sing', id, bpm, melody }
  }
  if (music.kind === 'rhythm') {
    const pattern = { feel: 'simple' as const, bars: music.beats.length === 8 ? 2 as const : 1 as const,
      cells: music.beats.map((mask) => [0, 1, 2, 3].filter((slot) => mask & (1 << slot))) }
    const onsets = onsetBeats(pattern)
    return {
      skill: 'rhythm', id, bpm, pattern, onsets,
      minIoiMs: minIoiBeats(onsets) * 60_000 / bpm,
      difficulty: computeDifficulty({ noteRangeSemitones: 0, chromaticism: 0, onsetsPerBeat: onsets.length / music.beats.length, bpm }),
    } satisfies RhythmPrompt
  }
  if (music.kind === 'melody') {
    let beat = 0
    const melodyNotes = music.notes.map((step, index) => {
      const durationBeats = music.lengths[index]!
      const note = { step, beat, durationBeats }
      beat += durationBeats + (music.rests?.[index] ?? 0)
      return note
    })
    const key = melodyKeys[music.scale ?? 0]!
    const semitones = music.notes.map((step) => stepToSemitones(step, key.mode))
    return {
      skill: 'sequence', id, bpm, tier: 3, key, melody: melodyNotes,
      steps: [...music.notes], contour: contourOf(music.notes),
      strong: melodyNotes.map((note) => note.beat % 2 === 0), choices: [1, 2, 3, 4, 5, 6, 7, 8],
      difficulty: computeDifficulty({ noteRangeSemitones: Math.max(...semitones) - Math.min(...semitones), chromaticism: 0, onsetsPerBeat: music.notes.length / beat, bpm }),
    } satisfies SequencePrompt
  }
  const odd = createRng(id).int(0, 4)
  if (music.kind === 'odd-rhythm') {
    const cells = music.beats.map((mask) => [0, 1, 2, 3].filter((slot) => mask & (1 << slot)))
    const changed = cells.map((cell, index) => index === music.changedBeat
      ? [0, 1, 2, 3].filter((slot) => music.changedMask & (1 << slot)) : cell)
    return {
      skill: 'odd', id, bpm, kind: 'rhythm', odd,
      clips: Array.from({ length: 5 }, (_, index) => ({ kind: 'rhythm' as const, feel: 'simple' as const, cells: index === odd ? changed : cells })),
      hints: [`Listen closely to beat ${music.changedBeat + 1}.`, 'One pattern has a different set of hits on that beat.'],
      why: `Number ${odd + 1} changed beat ${music.changedBeat + 1}.`,
    } satisfies OddPrompt
  }
  const changed = music.notes.with(music.changedNote, music.changedStep)
  return {
    skill: 'odd', id, bpm, kind: 'tune', odd,
    lengths: music.lengths, rests: music.rests,
    clips: Array.from({ length: 5 }, (_, index) => ({ kind: 'tune' as const, key: melodyKeys[music.scale ?? 0]!, steps: index === odd ? changed : music.notes })),
    hints: [`Listen closely to note ${music.changedNote + 1}.`, 'One version changes the pitch of that note.'],
    why: `Number ${odd + 1} changed note ${music.changedNote + 1}.`,
  } satisfies OddPrompt
}

// The first tap anchors beat one. Repeated hits in one slot collapse to a single hit.
export function tappedBeats(times: number[], bpm: number, count: number) {
  const beats = Array<number>(count).fill(0)
  for (const time of times) {
    const slot = Math.round((time - times[0]!) * bpm / 15)
    if (slot >= 0 && slot < count * 4) {
      const beat = Math.floor(slot / 4)
      beats[beat] = beats[beat]! | (1 << (slot % 4))
    }
  }
  return beats
}
