import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { RoundResult, ScoredSkill } from '../game/result'
import { MAX_ROUND } from '../game/scoring'
import { formatPoints } from './ui'

const NAMES: Record<ScoredSkill, string> = {
  key: 'Key', rhythm: 'Rhythm', tempo: 'Tempo', sequence: 'Melody', meter: 'Beat', origin: 'Origin',
}

/** Appears once a round is scored, with the way onward. */
export function ScoreBar({ result, children }: { result: RoundResult; children: ReactNode }) {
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
          {formatPoints(result.total)}
          <span className="text-base font-medium text-muted"> / {formatPoints(MAX_ROUND)}</span>
        </p>
        {result.scores.length > 1 && (
          <p className="text-sm text-muted">
            {result.scores.map(({ skill, points }) => `${NAMES[skill]} ${points}`).join(', ')} (of 1,000 each)
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">{children}</div>
    </section>
  )
}
