import { DailyMode } from '../rounds/DailyMode'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PastResults, ShareCard } from '../components/ShareCard'
import { ChallengeArt } from '../components/ChallengeArt'
import { placeText, type AtlasPrompt } from '../game/atlasPrompt'
import { dailyPrompts, localDay } from '../game/daily'
import { activeStreak, dailyTotals, withDailyRound, withRound } from '../state/save'
import type { DailyResult } from '../state/save'
import { getSave, updateSave, useSave } from '../state/store'
import { Run } from './Run'

function Summary({ result, earlier, finalTune }: { result: DailyResult; earlier: readonly DailyResult[]; finalTune?: AtlasPrompt['track'] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl bg-panel p-5 sm:p-10">
      <ChallengeArt kind="trophy" className="w-40" />
      <h2 ref={heading} tabIndex={-1} className="text-center text-2xl font-semibold">Daily Practice complete</h2>
      <ShareCard result={result} />
      {finalTune && <div className="w-full max-w-md text-sm text-cream/90">
        <p className="font-semibold">Tune Atlas · {finalTune.title}: {placeText(finalTune)}</p>
        <p>{finalTune.story}</p>
      </div>}
      <p className="text-center text-pretty text-cream/90">
        You’ve finished all five rounds. New rounds arrive tomorrow.
      </p>
      <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-raised px-6 font-semibold ring-1 ring-line ring-inset hover:bg-line">
        Choose a mode
      </a>
      <a className="underline" href="#/community">Try today’s bonus challenge</a>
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
  const lastPrompt = prompts.at(-1)
  return (
    <DailyMode value><Run
      title="Daily Practice"
      prompts={prompts}
      totals={totals}
      tempo
      finishOnLastScore
      onScored={(result, index) => {
        if (dailyTotals(getSave(), day).length !== index) return false
        updateSave((data) => withDailyRound(withRound(data, result), day, result.total))
        return true
      }}
      summary={
        <Summary
          // Days finished before results were kept have no card yet, so build it.
          result={save.history.find((r) => r.day === day) ?? { day, totals: [...totals], streak: Math.max(1, activeStreak(save, day)) }}
          earlier={save.history.filter((r) => r.day !== day)}
          finalTune={lastPrompt?.skill === 'atlas' ? lastPrompt.track : undefined}
        />
      }
    /></DailyMode>
  )
}
