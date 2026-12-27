import { useRef, useState } from 'react'
import { useAccount } from '../account/account'
import { ShareText } from '../components/ShareText'
import { appLink, isPublic } from '../components/ShareCard'
import { Button, Tape, accent } from '../components/ui'
import { MAX_ASSIGNED, MAX_TITLE, encodeAssignment, roundCount } from '../game/assignment'
import type { Assignment, AssignmentPart } from '../game/assignment'
import { LEVEL_CHOICES } from '../game/levels'
import type { Skill } from '../game/prompts'
import { field } from './Assigned'
import { ChallengeLibrary } from './ChallengeLibrary'
import { SKILLS, SKILL_IDS } from './skills'

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36)
const linkFor = (code: string) => `${appLink()}#/a/${code}`
/** A rule of thumb: about a minute per round. */
const MINUTES = 1

export function Teach() {
  const account = useAccount()
  return <AssignmentBuilder key={account.user?.uid} uid={account.user?.uid} accountsEnabled={account.phase !== 'disabled'} />
}

function AssignmentBuilder({ uid, accountsEnabled }: { uid?: string; accountsEnabled: boolean }) {
  const titleInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [seed, setSeed] = useState(newSeed)
  const [parts, setParts] = useState<(AssignmentPart & { id: number })[]>([
    { id: 0, skill: 'sequence', level: '1', count: 3 },
    { id: 1, skill: 'rhythm', level: '1simple', count: 2 },
  ])
  const total = roundCount(parts)
  const code = encodeAssignment({ seed, title, parts })
  const link = linkFor(code)

  const change = (id: number, patch: Partial<AssignmentPart>) =>
    setParts(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  function loadCopy(assignment: Assignment) {
    setTitle(assignment.title)
    setSeed(assignment.seed)
    setParts(assignment.parts.map((part, id) => ({ ...part, id })))
    titleInput.current?.focus()
  }

  return (
    <main className="flex flex-col gap-5">
      <Tape as="h1" className="self-start text-3xl">Make an assignment</Tape>
      <p className="max-w-prose text-pretty">
        Choose the rounds and send the link to your class. Everyone gets the same questions and students can play as guests.
      </p>

      <label className="flex max-w-xl flex-col gap-1 text-sm text-muted">
        Title
        <input
          ref={titleInput} className={field} value={title} maxLength={MAX_TITLE} placeholder="Week 3: thirds and eighth notes"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      <ul className="flex flex-col gap-3">
        {parts.map((p, i) => (
          <li
            key={p.id}
            style={accent(p.skill)}
            className="grid grid-cols-[1fr_auto] items-end gap-3 rounded-2xl border-l-8 border-(--accent) bg-panel p-4 sm:grid-cols-[1.2fr_1.2fr_auto_auto]"
          >
            <label className="col-span-2 flex flex-col gap-1 text-sm text-muted sm:col-span-1">
              Mode
              <select
                className={field}
                value={p.skill}
                onChange={(e) => {
                  const skill = e.target.value as Skill
                  change(p.id, { skill, level: LEVEL_CHOICES[skill][0]!.code })
                }}
              >
                {SKILL_IDS.map((id) => <option key={id} value={id}>{SKILLS[id].name}</option>)}
              </select>
            </label>
            <label className="col-span-2 flex flex-col gap-1 text-sm text-muted sm:col-span-1">
              Level
              <select className={field} value={p.level} onChange={(e) => change(p.id, { level: e.target.value })}>
                {LEVEL_CHOICES[p.skill].map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
            <div role="group" aria-label={`Rounds in part ${i + 1}`} className="flex items-center gap-2">
              <Button aria-label="One round less" disabled={p.count <= 1} onClick={() => change(p.id, { count: p.count - 1 })}>−</Button>
              <span className="min-w-20 text-center font-semibold">{p.count} {p.count === 1 ? 'round' : 'rounds'}</span>
              <Button aria-label="One round more" disabled={total >= MAX_ASSIGNED} onClick={() => change(p.id, { count: p.count + 1 })}>+</Button>
            </div>
            <Button variant="quiet" disabled={parts.length === 1} aria-label={`Remove part ${i + 1}`} onClick={() => setParts(parts.filter((q) => q.id !== p.id))}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          disabled={total >= MAX_ASSIGNED}
          onClick={() => setParts([...parts, { id: Math.max(...parts.map((p) => p.id)) + 1, skill: 'key', level: '1', count: 1 }])}
        >
          Add a part
        </Button>
        <Button variant="quiet" onClick={() => setSeed(newSeed())}>Draw other questions</Button>
        <p className="text-sm text-muted">
          {total} {total === 1 ? 'round' : 'rounds'}, about {total * MINUTES} {total * MINUTES === 1 ? 'minute' : 'minutes'}
          {total >= MAX_ASSIGNED && `. ${MAX_ASSIGNED} is the most one link can hold`}
        </p>
      </div>

      <section aria-label="Link" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
        <output className="rounded-lg bg-desk p-3 text-sm break-all">{link}</output>
        <div className="flex flex-wrap items-start gap-3">
          <div><ShareText label="Copy the link" text={link} /></div>
          <a
            href={link} target="_blank" rel="noopener"
            className="inline-flex min-h-11 items-center rounded-lg px-4 font-semibold underline decoration-line underline-offset-4 hover:decoration-cream"
          >
            Try it yourself
          </a>
        </div>
        {!isPublic() && (
          <p className="text-sm text-pretty text-close">
            You’re running Toneling on your own computer or network, so this link only works there.
          </p>
        )}
        <p className="max-w-prose text-sm text-pretty text-muted">
          At the end, students send you their result as a short text. Scores are counted on their own device and
          could be edited, so read them as practice notes, not as an exam.
        </p>
      </section>
      {uid ? <ChallengeLibrary uid={uid} code={code} linkFor={linkFor} onLoad={loadCopy} />
        : accountsEnabled && <p className="text-sm text-muted">
          <a href="#/account" className="text-cream underline underline-offset-4">Sign in</a> before building a challenge you want to keep in your account.
        </p>}
    </main>
  )
}
