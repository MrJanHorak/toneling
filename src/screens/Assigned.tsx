import { FIVE_COUNT, puzzleCode, puzzleIndex } from '../game/pitchFive'
import { ReactToChallenge } from '../components/Reactions'
import { WeeklyReward } from './Badges'
import { localDay } from '../game/daily'
import { Collect, NextSet } from './Collections'
import { requiresMic } from '../game/community'
import { Favorite } from '../components/Favorite'
import { replayChallenge, sum } from '../state/save'
import { useMemo, useState } from 'react'
import { ScoreRows } from '../components/ShareCard'
import { ShareText } from '../components/ShareText'
import { ChallengeArt } from '../components/ChallengeArt'
import { Button, Tape, field, formatPoints } from '../components/ui'
import { assignmentPrompts, choiceOf, decodeAssignment } from '../game/assignment'
import type { Assignment } from '../game/assignment'
import type { ChallengePrompt } from '../game/customMusic'
import { MAX_ROUND } from '../game/scoring'
import { assignmentText } from '../game/share'
import { assignmentTotals, withAssignmentRound, withRound } from '../state/save'
import { getSave, updateSave, useSave } from '../state/store'
import { Run } from './Run'
import { SKILLS } from './skills'

function bankIndex(code: string) {
  const seed = code.split('.')[1] ?? ''
  if (!seed.startsWith('pfive')) return null
  const index = puzzleIndex(seed, 0)
  return code === puzzleCode(index) ? index : null
}

const customNames = {
  five: 'Pitch Five', melody: 'Written melody', rhythm: 'Written rhythm', 'odd-melody': 'Melody odd-one-out',
  'odd-rhythm': 'Rhythm odd-one-out', tempo: 'Guess the Tempo', tuner: 'Tune the Melody', sing: 'Sing It Back',
}

function Summary({ code, listingId, title, prompts, totals, first, best }: { listingId?: string; code: string; first: number[]; best: number; title: string; prompts: readonly ChallengePrompt[]; totals: readonly number[] }) {
  const [name, setName] = useState('')
  const puzzle = bankIndex(code)
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-5 sm:p-10">
      <ChallengeArt kind="trophy" className="w-40" />
      <div className="flex w-full max-w-md flex-col gap-5">
        <p>
          <span className="text-5xl font-bold">{formatPoints(totals.reduce((a, b) => a + b, 0))}</span>
          <span className="text-muted"> / {formatPoints(prompts.length * MAX_ROUND)}</span>
        </p>
        {code.startsWith('1.week') && <WeeklyReward code={code} />}
        <p>{first === totals ? 'First attempt' : 'Practice replay'} · Personal best {formatPoints(best)}</p>
        {first !== totals && <p>First attempt {formatPoints(sum(first))}</p>}
        <p className="text-sm text-muted">Practice replays update your best. Your shared result and skill records stay the same.</p>
        <Button variant="primary" onClick={() => updateSave(data => replayChallenge(data, code))}>Play again</Button>
        {puzzle !== null && <a className="inline-flex min-h-11 items-center justify-center rounded-lg bg-raised font-bold"
          href={'#/a/' + puzzleCode((puzzle + 1) % FIVE_COUNT)}>Next Pitch Five puzzle</a>}
        {listingId && <ReactToChallenge target={{ id: listingId, code }} />}
        <Favorite code={code} />
        <Collect code={code} />
        <NextSet code={code} />
        <ScoreRows prompts={prompts} totals={totals} />
        <label className="flex flex-col gap-1 text-sm text-muted">
          Name (optional, included in the result you share)
          <input className={field} value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <ShareText
          label="Share my first result"
          text={assignmentText({ title, name, totals: first, skills: prompts.map((p) => p.skill) })}
        />
      </div>
      <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-raised px-6 font-semibold ring-1 ring-line ring-inset hover:bg-line">
        Keep practicing
      </a>
    </section>
  )
}

function Play({ code, listingId, assignment }: { listingId?: string; code: string; assignment: Assignment }) {
  const save = useSave()
  const prompts = useMemo(() => assignmentPrompts(assignment), [assignment])
  const first = assignmentTotals(save, code)
  const record = save.assignments.find(a => a.code === code)
  const totals = record?.replay ?? first
  const [started, setStarted] = useState(first.length >= prompts.length || bankIndex(code) !== null)
  const title = assignment.title || 'Your challenge'

  if (!started) {
    return (
      <main className="flex flex-col gap-5">
        <Tape as="h1" className="max-w-full self-start text-3xl break-words">{title}</Tape>
        <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-6 sm:flex-row sm:items-start sm:gap-8 sm:p-8">
          <ChallengeArt kind={assignment.parts[0]!.skill} className="w-36 shrink-0 sm:w-44" />
          <div className="flex w-full flex-col gap-4">
            <p className="text-pretty">
              This challenge has {prompts.length} {prompts.length === 1 ? 'round' : 'rounds'}. Finish a round to save your place. Your first result is the one you can share. Replay afterward to improve your personal best.
            </p>
            {code.startsWith('1.week') && <WeeklyReward code={code} preview />}
            {requiresMic(code) && <p className="font-semibold">You’ll need a microphone for Sing It Back.</p>}
            <Favorite code={code} />
            <Collect code={code} />
            <ul className="flex flex-col gap-1">
              {assignment.parts.map((p, i) => (
                <li key={i}>
                  <span className="font-semibold">{p.count} × {SKILLS[p.skill].name}</span>
                  <span className="text-muted"> ({p.custom ? customNames[p.custom.kind] : choiceOf(p).label})</span>
                </li>
              ))}
            </ul>
            <Button variant="primary" className="self-start px-6" onClick={() => setStarted(true)}>
              {totals.length > 0 ? `Continue at round ${totals.length + 1}` : 'Start'}
            </Button>
          </div>
        </section>
      </main>
    )
  }
  return (
    <Run
      key={record?.replay ? 'practice' : 'first'}
      title={title}
      prompts={prompts}
      totals={totals}
      tempo={false}
      onScored={(result, index) => {
        if (record?.replay) {
          if (getSave().assignments.find(a => a.code === code)?.replay?.length !== index) return false
          updateSave(data => replayChallenge(data, code, result.total, localDay()))
          return true
        }
        if (assignmentTotals(getSave(), code).length !== index) return false
        updateSave((data) => withAssignmentRound(withRound(data, result), code, result.total, localDay()))
        return true
      }}
      summary={<Summary listingId={listingId} code={code} first={first} best={record?.best ?? sum(first)} title={assignment.title} prompts={prompts} totals={totals} />}
    />
  )
}

/** A shared challenge. Everything about it is in the link. */
export function Assigned({ code, listingId }: { code: string; listingId?: string }) {
  const assignment = useMemo(() => decodeAssignment(code), [code])
  if (assignment) return <Play listingId={listingId} code={code} assignment={assignment} />
  return (
    <main className="flex flex-col gap-5">
      <Tape as="h1" className="self-start text-3xl">That link is broken</Tape>
      <p className="max-w-prose text-pretty">
        Part of the challenge link is missing or changed. Ask the sender to share it again.
      </p>
      <a href="#/" className="self-start underline decoration-line underline-offset-4 hover:decoration-cream">Go to Toneling</a>
    </main>
  )
}
