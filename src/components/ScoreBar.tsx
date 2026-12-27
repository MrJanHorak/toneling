import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { RoundResult, ScoredSkill } from '../game/result'
import { MAX_ROUND } from '../game/scoring'
import { formatPoints } from './ui'

const NAMES: Record<ScoredSkill, string> = {
  key: 'Key', rhythm: 'Rhythm', tempo: 'Tempo', sequence: 'Melody', meter: 'Beat', origin: 'Origin',
  tuning: 'Tuning', oddity: 'Odd one out',
}

/** Appears once a round is scored, with the way onward. */
export function ScoreBar({ result, comeback, skillScore, children }: {
  result: RoundResult
  /** The weak spot this round brought back. Only told now, since it can be the answer. */
  comeback?: string
  /** Display a single skill on its own 1,000-point scale, such as in a lesson. */
  skillScore?: ScoredSkill
  children: ReactNode
}) {
  const again = result.tested.some((t) => t.id === comeback && t.missed)
  const points = skillScore ? result.scores.find((score) => score.skill === skillScore)?.points : undefined
  const bar = useRef<HTMLElement>(null)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    bar.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [])
  return (
    <section
      ref={bar}
      aria-label="Round score"
      className="flex scroll-mb-4 flex-wrap items-center justify-between gap-4 rounded-2xl bg-panel p-4 sm:px-6"
    >
      <div>
        <p className="text-2xl font-bold">
          {formatPoints(points ?? result.total)}
          <span className="text-base font-medium text-muted"> / {formatPoints(points === undefined ? MAX_ROUND : 1000)}</span>
        </p>
        {result.scores.length > 1 && points === undefined && (
          <p className="text-sm text-muted">
            {result.scores.map(({ skill, points }) => `${NAMES[skill]} ${points}`).join(', ')} (of 1,000 each)
          </p>
        )}
        {comeback && (
          <p className="text-sm text-pretty text-cream">
            {again
              ? `“${comeback}” got away again, so it will be back.`
              : `Comeback! You missed “${comeback}” before, and now you’ve got it.`}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">{children}</div>
    </section>
  )
}
