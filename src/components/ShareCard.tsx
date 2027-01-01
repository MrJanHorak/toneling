import { dailyPrompts } from '../game/daily'
import type { Prompt } from '../game/prompts'
import { litSquares, shareText } from '../game/share'
import { MAX_ROUND } from '../game/scoring'
import { SKILLS } from '../screens/skills'
import type { DailyResult } from '../state/save'
import { ShareText } from './ShareText'
import { Button, Tape, accent, formatPoints } from './ui'

const SKILL_HEX: Record<string, string> = {
  key: '#f2b544',
  rhythm: '#ff8061',
  sequence: '#5fcbb2',
  tempo: '#a6b8ff',
  unmask: '#f29ac4',
  atlas: '#b9d968',
  tuner: '#6cc6ee',
  odd: '#cba0f5',
}

function downloadCardPng(result: DailyResult) {
  const { day, totals, streak } = result
  const prompts = dailyPrompts(day)
  const total = totals.reduce((a, b) => a + b, 0)
  const max = totals.length * MAX_ROUND
  const w = 720
  const h = 440 + prompts.length * 46
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Desk background + rounded panel
  ctx.fillStyle = '#16191b'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#414a4e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(24, 24, w - 48, h - 48, 28)
  ctx.stroke()

  // Header tape strip
  ctx.fillStyle = '#e9dfc3'
  ctx.beginPath()
  ctx.roundRect(56, 56, 232, 50, 6)
  ctx.fill()
  ctx.fillStyle = '#23201a'
  ctx.font = 'bold 28px system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('Toneling Daily', 74, 82)

  // Date
  ctx.fillStyle = '#a9b0ad'
  ctx.font = '500 20px system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(longDay(day), w - 56, 82)

  // Score headline
  ctx.textAlign = 'left'
  ctx.fillStyle = '#efe9db'
  ctx.font = 'bold 68px system-ui, sans-serif'
  const scoreText = formatPoints(total)
  ctx.fillText(scoreText, 56, 178)
  const scoreWidth = ctx.measureText(scoreText).width
  ctx.fillStyle = '#a9b0ad'
  ctx.font = '500 28px system-ui, sans-serif'
  ctx.fillText(` / ${formatPoints(max)}`, 56 + scoreWidth + 8, 186)

  // Skill rows with 5 lit squares each
  prompts.forEach(({ skill }, i) => {
    const y = 262 + i * 48
    const roundScore = totals[i] ?? 0
    const lit = litSquares(roundScore)
    ctx.fillStyle = '#efe9db'
    ctx.font = '500 22px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(SKILLS[skill].name, 56, y)

    ctx.fillStyle = '#efe9db'
    ctx.font = 'bold 22px system-ui, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(formatPoints(roundScore), w - 196, y)

    for (let n = 0; n < 5; n++) {
      ctx.fillStyle = n < lit ? (SKILL_HEX[skill] ?? '#f2b544') : '#2a3033'
      ctx.beginPath()
      ctx.roundRect(w - 172 + n * 24, y - 10, 18, 18, 4)
      ctx.fill()
    }
  })

  // Footer streak + URL
  const footerY = h - 72
  ctx.textAlign = 'left'
  ctx.fillStyle = '#efe9db'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.fillText(streak === 1 ? 'Day one of a new streak' : `${streak} days in a row`, 56, footerY)

  const link = publicLink()
  if (link) {
    ctx.textAlign = 'right'
    ctx.fillStyle = '#a9b0ad'
    ctx.font = '500 18px system-ui, sans-serif'
    ctx.fillText(link.replace(/^https?:\/\//, '').replace(/\/$/, ''), w - 56, footerY)
  }

  const a = document.createElement('a')
  a.download = `toneling-daily-${day}.png`
  a.href = canvas.toDataURL('image/png')
  a.click()
}

const longDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })

/** Only a published address is worth sending to someone. */
export const isPublic = () => !/^(localhost|127\.|10\.|192\.168\.|\[)/.test(location.hostname)
export const appLink = () => location.origin + location.pathname
const publicLink = () => (isPublic() ? appLink() : undefined)

function ShareButton({ result, compact }: { result: DailyResult; compact?: boolean }) {
  const text = shareText(result, dailyPrompts(result.day).map((p) => p.skill), publicLink())
  return <ShareText text={text} label={compact ? 'Share' : 'Share result'} compact={compact} />
}

/** Rounds as rows of lit squares. */
export function ScoreRows({ prompts, totals }: { prompts: readonly Pick<Prompt, 'id' | 'skill'>[]; totals: readonly number[] }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {prompts.map(({ id, skill }, i) => {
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
        <ScoreRows prompts={dailyPrompts(day)} totals={totals} />
        <p className="font-semibold">{streak === 1 ? 'Day one of a new streak' : `${streak} days in a row`}</p>
      </section>
      <div className="flex w-full flex-wrap items-center justify-center gap-3">
        <ShareButton result={result} />
        <Button onClick={() => downloadCardPng(result)}>Download image</Button>
      </div>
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
