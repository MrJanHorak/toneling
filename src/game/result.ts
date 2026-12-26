/** Everything that is scored and tracked. Tempo and meter are guessed inside other rounds. */
export const SCORED_SKILLS = ['key', 'rhythm', 'tempo', 'sequence', 'meter', 'origin', 'tuning', 'oddity'] as const
export type ScoredSkill = (typeof SCORED_SKILLS)[number]

export interface RoundResult {
  /** 0..5000 */
  total: number
  scores: { skill: ScoredSkill; points: number }[]
  /** Material this round tested, for weak-spot tracking. */
  tested: { kind: SpotKind; id: string; missed: boolean }[]
}

/** Kinds of material that come back after a miss. Ids are their display names. */
export type SpotKind = 'key' | 'interval' | 'subdivision'
export const SPOT_KINDS: readonly SpotKind[] = ['key', 'interval', 'subdivision']
