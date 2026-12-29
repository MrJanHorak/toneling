import { makeAtlasPrompt } from './atlasPrompt'
import { makeOddPrompt } from './odd'
import type { OddKind } from './odd'
import {
  keyAtLevel, makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt, modesWithInterval,
} from './prompts'
import type { KeyLevel, Prompt, RhythmLevel, SequenceTier, Skill } from './prompts'
import type { SpotKind } from './result'
import { cellById } from './rhythm'
import type { MeterFeel } from './rhythm'
import { makeTunerPrompt } from './tuner'
import type { TunerLevel } from './tuner'
import { makeUnmaskPrompt } from './unmask'

/** Everything that decides how hard a round is, for all modes. */
export interface Levels {
  keyLevel: KeyLevel
  rhythmLevel: RhythmLevel
  meter: MeterFeel | 'mixed'
  sequenceTier: SequenceTier
  tunerLevel: TunerLevel
  oddKind: OddKind
}

export function makePrompt(skill: Skill, levels: Levels, seed: string, focus?: string): Prompt {
  switch (skill) {
    case 'key':
      return makeKeyPrompt(seed, levels.keyLevel, focus)
    case 'rhythm':
      return makeRhythmPrompt(seed, levels.rhythmLevel, levels.meter, focus)
    case 'sequence':
      return makeSequencePrompt(seed, levels.sequenceTier, focus)
    case 'unmask':
      return makeUnmaskPrompt(seed, levels.keyLevel)
    case 'atlas':
      return makeAtlasPrompt(seed)
    case 'tuner':
      return makeTunerPrompt(seed, levels.tunerLevel)
    case 'odd':
      return makeOddPrompt(seed, levels.oddKind)
  }
}

/** The settings a mode's rounds depend on, as a short text: "2", or "1-mixed" for rhythm. */
export function levelId(skill: Skill, levels: Levels): string {
  switch (skill) {
    case 'key':
    case 'unmask':
      return `${levels.keyLevel}`
    case 'rhythm':
      return `${levels.rhythmLevel}-${levels.meter}`
    case 'sequence':
      return `${levels.sequenceTier}`
    case 'tuner':
      return `${levels.tunerLevel}`
    case 'odd':
      return levels.oddKind
    case 'atlas':
      return ''
  }
}

// ---------------------------------------------------------------- Weak spots

/** The mode that trains each kind of weak spot. */
export const SPOT_SKILL = { key: 'key', interval: 'sequence', subdivision: 'rhythm' } as const
export const spotKindOf = (skill: Skill): SpotKind | null =>
  skill === 'key' ? 'key' : skill === 'sequence' ? 'interval' : skill === 'rhythm' ? 'subdivision' : null

/** Whether a mode can bring this weak spot back at the player's level. */
export function canFocus(kind: SpotKind, id: string, levels: Levels): boolean {
  switch (kind) {
    case 'key':
      return keyAtLevel(id, levels.keyLevel) !== null
    case 'interval':
      return modesWithInterval(id, levels.sequenceTier).length > 0
    case 'subdivision': {
      const found = cellById(id, levels.rhythmLevel)
      return found !== null && (levels.meter === 'mixed' || levels.meter === found.feel)
    }
  }
}

/** The gentlest levels at which this weak spot appears, or null for an unknown id. */
export function levelsFor(kind: SpotKind, id: string, levels: Levels): Levels | null {
  for (const n of [1, 2, 3] as const) {
    const candidate: Levels = {
      ...levels, meter: 'mixed', keyLevel: n, rhythmLevel: n, sequenceTier: n,
    }
    if (canFocus(kind, id, candidate)) return candidate
  }
  return null
}
