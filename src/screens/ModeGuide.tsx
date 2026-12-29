import { ModeIcon } from '../components/ChallengeArt'
import { GuideDialog, GuideTopic } from '../components/GuideDialog'
import type { Skill } from '../game/prompts'
import { SKILLS, SKILL_IDS } from './skills'

const colors: Record<Skill, string> = {
  sequence: 'text-sequence', rhythm: 'text-rhythm', odd: 'text-odd', key: 'text-key',
  unmask: 'text-unmask', atlas: 'text-atlas', tuner: 'text-tuner',
}

const variations = {
  sequence: <>
    <p>Choose <strong>Pitch Five</strong> for five guesses on an 88-key piano. For your own puzzle, choose <strong>Pitch Five · Write five notes</strong> under Mode.</p>
    <p><strong>Missing Note</strong> asks players to fill a gap in a melody.</p>
    <p>For <strong>Musical Memory</strong>, set six rounds in one part to grow a melody from three notes to eight.</p>
  </>,
  rhythm: <p>Choose <strong>Keep the Beat</strong> to see if players can hold the pulse after the clicks stop.</p>,
  odd: <p>Try <strong>Chord Detective</strong> to identify a chord, or <strong>Find the Mistake</strong> to spot the note that changed.</p>,
}

export function ModeGuide() {
  return <GuideDialog title="Mode guide"
    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sequence/10 px-4 text-sm font-semibold text-sequence hover:bg-sequence/20"
    trigger={<><span aria-hidden="true" className="grid size-6 place-items-center rounded-full border border-current">?</span>Mode guide</>}>
    <p className="mb-3 text-sm text-cream">Pick a <strong>Mode</strong> for each part. Explore its variations under <strong>Level</strong>.</p>
    <div className="grid gap-2">
      {SKILL_IDS.map(id => (
        <GuideTopic key={id} title={SKILLS[id].name} color={colors[id]} icon={<ModeIcon kind={id} />} initiallyOpen={id === 'sequence'}>
          <div className="grid gap-2">
            <p>{SKILLS[id].pitch}</p>
            {id === 'sequence' || id === 'rhythm' || id === 'odd' ? variations[id] : null}
          </div>
        </GuideTopic>
      ))}
      <GuideTopic title="Write your own" color="text-tempo" icon={<ModeIcon kind="studio" />}>
        <p>Under <strong>Mode</strong>, choose <strong>Write a melody</strong> or <strong>Write a rhythm</strong>. You can also make an odd-one-out puzzle, a tempo or tuning challenge, or a melody to sing back.</p>
        <p className="mt-2 border-l-2 border-tempo pl-3"><strong>Draw other questions</strong> changes generated rounds and keeps your written notes and beats.</p>
      </GuideTopic>
    </div>
  </GuideDialog>
}
