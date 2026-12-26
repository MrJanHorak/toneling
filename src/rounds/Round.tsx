import type { Prompt } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { AtlasRound } from './AtlasRound'
import { KeyRound } from './KeyRound'
import { OddRound } from './OddRound'
import { RhythmRound } from './RhythmRound'
import { SequenceRound } from './SequenceRound'
import { TunerRound } from './TunerRound'
import { UnmaskRound } from './UnmaskRound'

/** Renders the right round. Give it `key={prompt.id}` so each prompt starts clean. */
export function Round({ prompt, onScored, forceTempo }: {
  prompt: Prompt
  onScored: (result: RoundResult) => void
  /** Daily rounds always include the tempo guess. */
  forceTempo?: boolean
}) {
  switch (prompt.skill) {
    case 'key':
      return <KeyRound prompt={prompt} onScored={onScored} />
    case 'rhythm':
      return <RhythmRound prompt={prompt} onScored={onScored} forceTempo={forceTempo} />
    case 'sequence':
      return <SequenceRound prompt={prompt} onScored={onScored} />
    case 'unmask':
      return <UnmaskRound prompt={prompt} onScored={onScored} />
    case 'atlas':
      return <AtlasRound prompt={prompt} onScored={onScored} />
    case 'tuner':
      return <TunerRound prompt={prompt} onScored={onScored} />
    case 'odd':
      return <OddRound prompt={prompt} onScored={onScored} />
  }
}
