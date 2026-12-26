import { useMemo, useState } from 'react'
import { ScoreRows } from '../components/ShareCard'
import { ShareText } from '../components/ShareText'
import { Toneling } from '../components/Toneling'
import { Button, Tape, formatPoints } from '../components/ui'
import { assignmentPrompts, choiceOf, decodeAssignment } from '../game/assignment'
import type { Assignment } from '../game/assignment'
import type { Prompt } from '../game/prompts'
import { MAX_ROUND } from '../game/scoring'
import { assignmentText } from '../game/share'
import { assignmentTotals, withAssignmentRound, withRound } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { Run } from './Run'
import { SKILLS } from './skills'

export const field = 'min-h-11 w-full min-w-0 rounded-lg bg-raised px-3 text-base text-cream ring-1 ring-line ring-inset'

function Summary({ title, prompts, totals }: { title: string; prompts: readonly Prompt[]; totals: readonly number[] }) {
  const [name, setName] = useState('')
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-5 sm:p-10">
      <Toneling mood="happy" className="w-28" />
      <div className="flex w-full max-w-md flex-col gap-5">
        <p>
          <span className="text-5xl font-bold">{formatPoints(totals.reduce((a, b) => a + b, 0))}</span>
          <span className="text-muted"> / {formatPoints(prompts.length * MAX_ROUND)}</span>
        </p>
        <ScoreRows prompts={prompts} totals={totals} />
        <label className="flex flex-col gap-1 text-sm text-muted">
          Your name, if your teacher wants it. It only goes into the text you send.
          <input className={field} value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <ShareText
          label="Send my result"
          text={assignmentText({ title, name, totals, skills: prompts.map((p) => p.skill) })}
        />
      </div>
      <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-raised px-6 font-semibold ring-1 ring-line ring-inset hover:bg-line">
        Keep practicing
      </a>
    </section>
  )
}

function Play({ code, assignment }: { code: string; assignment: Assignment }) {
  const save = useSave()
  const prompts = useMemo(() => assignmentPrompts(assignment), [assignment])
  const totals = assignmentTotals(save, code)
  const [started, setStarted] = useState(totals.length >= prompts.length)
  const title = assignment.title || 'Your assignment'

  if (!started) {
    return (
      <main className="flex flex-col gap-5">
        <Tape as="h1" className="max-w-full self-start text-3xl break-words">{title}</Tape>
        <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-6 sm:flex-row sm:items-start sm:gap-8 sm:p-8">
          <Toneling mood="ready" className="w-28 shrink-0 sm:w-36" />
          <div className="flex w-full flex-col gap-4">
            <p className="text-pretty">
              Your teacher picked {prompts.length} {prompts.length === 1 ? 'round' : 'rounds'} for you. Each one counts
              once, and you can stop and come back on this device.
            </p>
            <ul className="flex flex-col gap-1">
              {assignment.parts.map((p, i) => (
                <li key={i}>
                  <span className="font-semibold">{p.count} × {SKILLS[p.skill].name}</span>
                  <span className="text-muted"> ({choiceOf(p).label})</span>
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
      title={title}
      prompts={prompts}
      totals={totals}
      tempo={false}
      onScored={(r) => updateSave((d) => withAssignmentRound(withRound(d, r), code, r.total))}
      summary={<Summary title={assignment.title} prompts={prompts} totals={totals} />}
    />
  )
}

/** A teacher's assignment. Everything about it is in the link. */
export function Assigned({ code }: { code: string }) {
  const assignment = useMemo(() => decodeAssignment(code), [code])
  if (assignment) return <Play code={code} assignment={assignment} />
  return (
    <main className="flex flex-col gap-5">
      <Tape as="h1" className="self-start text-3xl">That link is broken</Tape>
      <p className="max-w-prose text-pretty">
        Part of the assignment’s address is missing or changed. Ask your teacher to send the link again, and copy
        all of it.
      </p>
      <a href="#/" className="self-start underline decoration-line underline-offset-4 hover:decoration-cream">Go to Toneling</a>
    </main>
  )
}
