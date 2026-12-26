/** Everything that is scored and tracked. Tempo and meter are guessed inside other rounds. */
export type ScoredSkill = 'key' | 'rhythm' | 'tempo' | 'sequence' | 'meter' | 'origin'

export interface RoundResult {
  /** 0..5000 */
  total: number
  scores: { skill: ScoredSkill; points: number }[]
  /** Material this round tested, for weak-spot tracking. */
  tested: { kind: 'key' | 'subdivision'; id: string; missed: boolean }[]
}
