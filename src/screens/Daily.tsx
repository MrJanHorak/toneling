import { useMemo, useState } from 'react'
import { PastResults, ShareCard } from '../components/ShareCard'
import { Toneling } from '../components/Toneling'
import { dailyPrompts, localDay } from '../game/daily'
import { activeStreak, dailyTotals, withDailyRound, withRound } from '../state/save'
import type { DailyResult } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { Run } from './Run'

function Summary({ result, earlier }: { result: DailyResult; earlier: readonly DailyResult[] }) {
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-5 sm:p-10">
      <Toneling mood="happy" className="w-28" />
      <ShareCard result={result} />
      <p className="text-center text-pretty text-cream/90">
        New rounds arrive tomorrow. Until then, practice any mode as much as you like.
      </p>
      <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-raised px-6 font-semibold ring-1 ring-line ring-inset hover:bg-line">
        Choose a mode
      </a>
      <PastResults results={earlier.slice(0, 7)} />
    </section>
  )
}

export function Daily() {
  const save = useSave()
  // Fixed for this visit, so playing past midnight finishes the set you started.
  const [day] = useState(() => localDay())
  const prompts = useMemo(() => dailyPrompts(day), [day])
  const totals = dailyTotals(save, day)
  return (
    <Run
      title="Daily Practice"
      prompts={prompts}
      totals={totals}
      tempo
      onScored={(r) => updateSave((d) => withDailyRound(withRound(d, r), day, r.total))}
      summary={
        <Summary
          // Days finished before results were kept have no card yet, so build it.
          result={save.history.find((r) => r.day === day) ?? { day, totals: [...totals], streak: Math.max(1, activeStreak(save, day)) }}
          earlier={save.history.filter((r) => r.day !== day)}
        />
      }
    />
  )
}
