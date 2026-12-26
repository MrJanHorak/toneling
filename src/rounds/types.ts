import type { RoundResult } from '../game/result'

export interface RoundProps<P> {
  prompt: P
  /** Called exactly once, when the round's score is final. The round stays up as a reveal. */
  onScored: (result: RoundResult) => void
}
