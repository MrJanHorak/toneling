import type { ChallengePrompt } from '../game/customMusic'
import type { RoundResult } from '../game/result'
import { lazy, Suspense } from 'react'
import { KeyRound } from './KeyRound'
import { OddRound, ListeningQuiz } from './OddRound'
import { RhythmRound } from './RhythmRound'
import { SequenceRound } from './SequenceRound'
import { TunerRound } from './TunerRound'
import { UnmaskRound } from './UnmaskRound'
import { RoundHelp } from './RoundHelp'
import { CreatedSingRound, CreatedTempoRound, CreatedTunerRound } from './CreatedRound'

const PitchFiveRound = lazy(() => import('./PitchFiveRound').then(m => ({ default: m.PitchFiveRound })))
const AtlasRound = lazy(() => import('./AtlasRound').then(m => ({ default: m.AtlasRound })))

interface Props {
  prompt: ChallengePrompt
  onScored: (result: RoundResult) => void
  /** Whether rhythm rounds ask for the tempo. Left out, the player decides. */
  tempo?: boolean
}

function RoundContent({ prompt, onScored, tempo }: Props) {
  if ('custom' in prompt) {
    switch (prompt.custom) {
      case 'five': return <Suspense fallback={<p>Loading piano...</p>}><PitchFiveRound id={prompt.id} answer={prompt.pitches} onScored={onScored} /></Suspense>
      case 'tempo': return <CreatedTempoRound prompt={prompt} onScored={onScored} />
      case 'tuner': return <CreatedTunerRound prompt={prompt} onScored={onScored} />
      case 'sing': return <CreatedSingRound prompt={prompt} onScored={onScored} />
    }
  }
  switch (prompt.skill) {
    case 'key':
      return <KeyRound prompt={prompt} onScored={onScored} />
    case 'rhythm':
      return <RhythmRound prompt={prompt} onScored={onScored} tempo={tempo} />
    case 'sequence':
      return <SequenceRound prompt={prompt} onScored={onScored} />
    case 'unmask':
      return <UnmaskRound prompt={prompt} onScored={onScored} />
    case 'atlas':
      return <Suspense fallback={<p role="status">Loading the map…</p>}><AtlasRound prompt={prompt} onScored={onScored} /></Suspense>
    case 'tuner':
      return <TunerRound prompt={prompt} onScored={onScored} />
    case 'odd':
      if (prompt.quiz) return <ListeningQuiz prompt={prompt} onScored={onScored} />
      return <OddRound prompt={prompt} onScored={onScored} />
  }
}

/** Renders the right round. Give it `key={prompt.id}` so each prompt starts clean. */
export function Round(props: Props) {
  return <div className="flex flex-col gap-2"><RoundHelp prompt={props.prompt} /><RoundContent {...props} /></div>
}
