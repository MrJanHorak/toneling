import { useState } from 'react'
import { dailyPrompts } from '../game/daily'
import { litSquares, shareText } from '../game/share'
import { MAX_ROUND } from '../game/scoring'
import { SKILLS } from '../screens/skills'
import type { DailyResult } from '../state/save'
import { Button, Tape, accent, formatPoints } from './ui'

const longDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })

/** Only a published address is worth sending to someone. */
const publicLink = () =>
  /^(localhost|127\.|10\.|192\.168\.|\[)/.test(location.hostname) ? undefined : location.origin + location.pathname

function ShareButton({ result, compact }: { result: DailyResult; compact?: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const text = shareText(result, dailyPrompts(result.day).map((p) => p.skill), publicLink())

  async function share() {
    // Phones have a share sheet. Elsewhere the clipboard is more useful.
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ text })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('manual') // No clipboard without https, or permission was refused.
    }
  }

  return (
    <div className={compact ? 'contents' : 'flex w-full flex-col items-center gap-3'}>
      <Button variant={compact ? 'quiet' : 'primary'} onClick={() => void share()}>
        {state === 'copied' ? 'Copied!' : compact ? 'Share' : 'Share result'}
      </Button>
      <span role="status" className="sr-only">{state === 'copied' ? 'Result copied to the clipboard' : ''}</span>
      {state === 'manual' && (
        <label className="flex w-full flex-col gap-1 text-sm text-muted">
          Copy this text
          <textarea
            readOnly
            rows={text.split('\n').length}
            value={text}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg bg-raised p-3 text-base text-cream"
          />
        </label>
      )}
    </div>
  )
}

/** The finished day as a card. It holds scores only, so a screenshot gives nothing away either. */
export function ShareCard({ result }: { result: DailyResult }) {
  const { day, totals, streak } = result
  const sum = totals.reduce((a, b) => a + b, 0)
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <section aria-label="Result card" className="flex w-full flex-col gap-4 rounded-2xl bg-desk p-5 ring-1 ring-line ring-inset">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tape className="text-2xl">Toneling Daily</Tape>
          <span className="text-sm text-muted">{longDay(day)}</span>
        </div>
        <p>
          <span className="text-5xl font-bold">{formatPoints(sum)}</span>
          <span className="text-muted"> / {formatPoints(totals.length * MAX_ROUND)}</span>
        </p>
        <ol className="flex flex-col gap-2.5">
          {dailyPrompts(day).map(({ id, skill }, i) => {
            const total = totals[i] ?? 0
            const lit = litSquares(total)
            return (
              <li key={id} style={accent(skill)} className="flex items-center gap-3">
                <span className="grow text-sm font-medium">{SKILLS[skill].name}</span>
                <span className="text-sm font-semibold">{formatPoints(total)}</span>
                <span aria-hidden="true" className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <span key={n} className={`size-4 rounded-[3px] ${n < lit ? 'bg-(--accent)' : 'bg-raised'}`} />
                  ))}
                </span>
              </li>
            )
          })}
        </ol>
        <p className="font-semibold">{streak === 1 ? 'Day one of a new streak' : `${streak} days in a row`}</p>
      </section>
      <ShareButton result={result} />
    </div>
  )
}

/** Earlier days, straight from this browser's storage. */
export function PastResults({ results }: { results: readonly DailyResult[] }) {
  if (results.length === 0) return null
  return (
    <section className="w-full max-w-md">
      <h2 className="mb-1 font-semibold">Earlier days</h2>
      <ul>
        {results.map((r) => (
          <li key={r.day} className="flex flex-wrap items-center gap-x-3 border-t border-line text-sm">
            <span className="grow">{longDay(r.day)}</span>
            <span className="font-semibold">{formatPoints(r.totals.reduce((a, b) => a + b, 0))}</span>
            <ShareButton result={r} compact />
          </li>
        ))}
      </ul>
    </section>
  )
}
