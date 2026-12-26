import { useMemo, useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Toneling } from '../components/Toneling'
import { Button, Tape, accent, formatPoints } from '../components/ui'
import { DAILY_ROUNDS, dailyPrompts, localDay } from '../game/daily'
import type { Prompt } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { MAX_ROUND } from '../game/scoring'
import { Round } from '../rounds/Round'
import { activeStreak, dailyTotals, withDailyRound, withRound } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { SKILLS } from './skills'

function Progress({ prompts, totals, current }: {
  prompts: readonly Prompt[]
  totals: readonly number[]
  current: number
}) {
  return (
    <ol className="flex gap-1.5" aria-label="Daily rounds">
      {prompts.map((p, i) => {
        const total = totals[i]
        const state = total !== undefined ? `${formatPoints(total)} points` : i === current ? 'now' : 'to come'
        return (
          <li
            key={p.id}
            style={accent(p.skill)}
            aria-label={`Round ${i + 1}, ${SKILLS[p.skill].name}: ${state}`}
            aria-current={i === current ? 'step' : undefined}
            className="h-3 w-9 overflow-hidden rounded-[3px] bg-raised aria-[current=step]:ring-2 aria-[current=step]:ring-(--accent) sm:w-12"
          >
            {total !== undefined && (
              <span className="block h-full bg-(--accent)" style={{ width: `${Math.max(8, (total / MAX_ROUND) * 100)}%` }} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Summary({ prompts, totals, streak }: {
  prompts: readonly Prompt[]
  totals: readonly number[]
  streak: number
}) {
  const sum = totals.reduce((a, b) => a + b, 0)
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-6 sm:p-10">
      <Toneling mood="happy" className="w-36" />
      <div className="text-center">
        <p className="text-5xl font-bold">{formatPoints(sum)}</p>
        <p className="text-muted">of {formatPoints(DAILY_ROUNDS * MAX_ROUND)} points</p>
        <p className="mt-3 text-lg font-semibold">
          {streak === 1 ? 'Day one of a new streak.' : `${streak} days in a row!`}
        </p>
      </div>
      <ol className="flex w-full max-w-md flex-col gap-3">
        {prompts.map((p, i) => (
          <li key={p.id} style={accent(p.skill)} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
            <span className="font-medium">{SKILLS[p.skill].name}</span>
            <span className="font-semibold">{formatPoints(totals[i] ?? 0)}</span>
            <span className="col-span-2 h-2 overflow-hidden rounded-[3px] bg-raised">
              <span className="block h-full bg-(--accent)" style={{ width: `${((totals[i] ?? 0) / MAX_ROUND) * 100}%` }} />
            </span>
          </li>
        ))}
      </ol>
      <p className="text-center text-pretty text-cream/90">
        New rounds arrive tomorrow. Until then, practice any mode as much as you like.
      </p>
      <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-key px-6 font-semibold text-ink hover:brightness-110">
        Choose a mode
      </a>
    </section>
  )
}

export function Daily() {
  const save = useSave()
  // Fixed for this visit, so playing past midnight finishes the set you started.
  const [day] = useState(() => localDay())
  const prompts = useMemo(() => dailyPrompts(day), [day])
  const totals = dailyTotals(save, day)
  const [index, setIndex] = useState(totals.length)
  const [result, setResult] = useState<RoundResult | null>(null)

  const prompt = prompts[index]
  return (
    <main style={prompt ? accent(prompt.skill) : undefined} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h1" className="text-3xl">
          {prompt ? SKILLS[prompt.skill].name : 'Daily Practice'}
        </Tape>
        <div className="flex items-center gap-3">
          {prompt && <span className="text-sm text-muted">Round {index + 1} of {DAILY_ROUNDS}</span>}
          <Progress prompts={prompts} totals={totals} current={index} />
        </div>
      </div>
      {prompt ? (
        <Round
          key={prompt.id}
          prompt={prompt}
          forceTempo
          onScored={(r) => {
            // Saved at once: reloading resumes at the next round and can't replay this one.
            updateSave((d) => withDailyRound(withRound(d, r), day, r.total))
            setResult(r)
          }}
        />
      ) : (
        <Summary prompts={prompts} totals={totals} streak={activeStreak(save, day)} />
      )}
      {prompt && result && (
        <ScoreBar result={result}>
          <Button
            variant="primary"
            onClick={() => {
              setResult(null)
              setIndex(index + 1)
              window.scrollTo(0, 0)
            }}
          >
            {index + 1 < DAILY_ROUNDS ? 'Next round' : 'See results'}
          </Button>
        </ScoreBar>
      )}
    </main>
  )
}
