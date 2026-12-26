import { useState } from 'react'
import type { ReactNode } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Button, Tape, accent, formatPoints } from '../components/ui'
import type { Prompt } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { MAX_ROUND } from '../game/scoring'
import { Round } from '../rounds/Round'
import { SKILLS } from './skills'

function Progress({ prompts, totals, current }: {
  prompts: readonly Prompt[]
  totals: readonly number[]
  current: number
}) {
  return (
    <ol className="flex max-w-full gap-1.5" aria-label="Rounds">
      {prompts.map((p, i) => {
        const total = totals[i]
        const state = total !== undefined ? `${formatPoints(total)} points` : i === current ? 'now' : 'to come'
        return (
          <li
            key={p.id}
            style={accent(p.skill)}
            aria-label={`Round ${i + 1}, ${SKILLS[p.skill].name}: ${state}`}
            aria-current={i === current ? 'step' : undefined}
            className={`h-3 overflow-hidden rounded-[3px] bg-raised aria-[current=step]:ring-2 aria-[current=step]:ring-(--accent) ${
              prompts.length > 8 ? 'w-2 sm:w-4' : 'w-9 sm:w-12'
            }`}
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

/** Plays a fixed set of rounds once, in order, then shows `summary`. */
export function Run({ title, prompts, totals, tempo, onScored, summary }: {
  title: string
  prompts: readonly Prompt[]
  /** Finished rounds. Playing resumes after them. */
  totals: readonly number[]
  /** Whether rhythm rounds ask for the tempo, so everyone is scored on the same things. */
  tempo: boolean
  /** Save the round here: reloading then resumes at the next one and can't replay this one. */
  onScored: (result: RoundResult) => void
  summary: ReactNode
}) {
  const [index, setIndex] = useState(totals.length)
  const [result, setResult] = useState<RoundResult | null>(null)
  const prompt = prompts[index]
  return (
    <main style={prompt ? accent(prompt.skill) : undefined} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h1" className="max-w-full text-3xl break-words">{prompt ? SKILLS[prompt.skill].name : title}</Tape>
        <div className="flex flex-wrap items-center gap-3">
          {prompt && <span className="text-sm text-muted">Round {index + 1} of {prompts.length}</span>}
          <Progress prompts={prompts} totals={totals} current={index} />
        </div>
      </div>
      {prompt ? (
        <Round
          key={prompt.id}
          prompt={prompt}
          tempo={tempo}
          onScored={(r) => {
            onScored(r)
            setResult(r)
          }}
        />
      ) : summary}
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
            {index + 1 < prompts.length ? 'Next round' : 'See results'}
          </Button>
        </ScoreBar>
      )}
    </main>
  )
}
