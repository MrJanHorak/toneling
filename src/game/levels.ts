import type { Levels } from './make'
import type { Skill } from './prompts'

interface Option<T> { value: T; label: string }

/** The levels of every mode, in words. */
export const LEVEL_NAMES: { [K in keyof Levels]: readonly Option<Levels[K]>[] } = {
  keyLevel: [
    { value: 1, label: 'Around C' },
    { value: 2, label: 'Up to 3 ♯/♭' },
    { value: 3, label: 'All 24 keys' },
  ],
  rhythmLevel: [
    { value: 1, label: 'Beats & eighths' },
    { value: 2, label: 'Sixteenths' },
    { value: 3, label: 'Syncopation' },
  ],
  meter: [
    { value: 'mixed', label: 'Mixed' },
    { value: 'simple', label: '4/4' },
    { value: 'compound', label: '6/8' },
  ],
  sequenceTier: [
    { value: 0, label: 'Shape' },
    { value: 1, label: '1-3-5' },
    { value: 2, label: 'Five notes' },
    { value: 3, label: 'Full scale' },
  ],
  tunerLevel: [
    { value: 1, label: 'Match the band' },
    { value: 2, label: 'Fine tuning' },
    { value: 3, label: 'From memory' },
  ],
  oddKind: [
    { value: 'sound', label: 'Sound' },
    { value: 'chord', label: 'Chord' },
    { value: 'rhythm', label: 'Rhythm' },
    { value: 'tune', label: 'Tune' },
  ],
}

export interface LevelChoice {
  /** Used in assignment links, so a published code must keep its meaning. */
  code: string
  label: string
  levels: Partial<Levels>
}

const choices = <K extends keyof Levels>(field: K): LevelChoice[] =>
  LEVEL_NAMES[field].map(({ value, label }) => ({
    code: String(value), label, levels: { [field]: value } as Partial<Levels>,
  }))

/** Every level of a mode as one flat list. Rhythm combines difficulty and meter. */
export const LEVEL_CHOICES: Record<Skill, readonly LevelChoice[]> = {
  key: choices('keyLevel'),
  rhythm: [...LEVEL_NAMES.rhythmLevel.flatMap((level) =>
    LEVEL_NAMES.meter.map((meter) => ({
      code: `${level.value}${meter.value}`,
      label: `${level.label}, ${meter.value === 'mixed' ? '4/4 and 6/8' : meter.label}`,
      levels: { rhythmLevel: level.value, meter: meter.value },
    })),
  ), { code: 'pulse', label: 'Keep the Beat', levels: { rhythmLevel: 1, meter: 'simple' } }],
  sequence: [
    ...choices('sequenceTier'),
    { code: 'five', label: 'Pitch Five', levels: {} },
    { code: 'gap', label: 'Missing Note', levels: { sequenceTier: 2 } },
    { code: 'memory', label: 'Musical Memory', levels: { sequenceTier: 2 } },
  ],
  unmask: choices('keyLevel'),
  atlas: [{ code: '', label: 'The whole world', levels: {} }],
  tuner: choices('tunerLevel'),
  odd: [
    ...choices('oddKind'),
    { code: 'detect', label: 'Chord Detective', levels: { oddKind: 'chord' } },
    { code: 'mistake', label: 'Find the Mistake', levels: { oddKind: 'tune' } },
  ],
}
