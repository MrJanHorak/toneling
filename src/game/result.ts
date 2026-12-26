/** Everything that is scored and tracked. Tempo is guessed inside rhythm rounds. */
export type ScoredSkill = 'key' | 'rhythm' | 'tempo' | 'sequence'

export interface RoundResult {
  /** 0..5000 */
  total: number
  scores: { skill: ScoredSkill; points: number }[]
  /** Material this round tested, for weak-spot tracking. */
  tested: { kind: 'key' | 'subdivision'; id: string; missed: boolean }[]
}
