import type { Prompt } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { KeyRound } from './KeyRound'

/** Renders the right round. Give it `key={prompt.id}` so each prompt starts clean. */
export function Round({ prompt, onScored }: {
  prompt: Prompt
  onScored: (result: RoundResult) => void
  /** Daily rounds always include the tempo guess. */
  forceTempo?: boolean
}) {
  switch (prompt.skill) {
    case 'key':
      return <KeyRound prompt={prompt} onScored={onScored} />
    default:
      return null
  }
}
