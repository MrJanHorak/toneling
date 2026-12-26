import { Toneling } from '../components/Toneling'
import { Meter, Tape, accent, formatPoints } from '../components/ui'
import { DAILY_ROUNDS, localDay } from '../game/daily'
import type { Skill } from '../game/prompts'
import { accuracy, activeStreak, dailyTotals, weakest } from '../state/save'
import type { SaveData } from '../state/save'
import { useSave } from '../state/store'
import { SKILLS, SKILL_IDS } from './skills'

const linkButton =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold hover:brightness-110'

function DailyCard({ save }: { save: SaveData }) {
  const today = localDay()
  const totals = dailyTotals(save, today)
  const streak = activeStreak(save, today)
  const done = totals.length >= DAILY_ROUNDS
  const score = formatPoints(totals.reduce((a, b) => a + b, 0))
  return (
    <section className="flex flex-col items-center gap-5 rounded-2xl bg-panel p-6 sm:flex-row sm:gap-8 sm:p-8">
      <Toneling mood={done ? 'happy' : 'ready'} className="w-32 shrink-0 sm:w-40" />
      <div className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left">
        <Tape as="h1" className="text-3xl sm:text-4xl">Daily Practice</Tape>
        <p className="max-w-prose text-pretty text-cream/90">
          {done
            ? `Finished with ${score} of 25,000. New rounds arrive tomorrow.`
            : totals.length > 0
              ? `${totals.length} of ${DAILY_ROUNDS} rounds done, ${score} points so far.`
              : 'Five rounds: melody, rhythm twice, key, and a tune to find on the map. About five minutes.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a href="#/daily" className={`${linkButton} bg-key px-6 text-ink`}>
            {done ? 'See results' : totals.length > 0 ? 'Continue' : 'Start today’s rounds'}
          </a>
          {streak > 0 && (
            <p className="font-semibold">
              {streak}-day streak
              {save.streak.best > streak && (
                <span className="font-normal text-muted"> (best {save.streak.best})</span>
              )}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

/** One mode as a channel strip: level meter on top, tape label, faceplate notes. */
function Channel({ skill, save }: { skill: Skill; save: SaveData }) {
  const acc = accuracy(save, skill === 'unmask' ? 'meter' : skill === 'atlas' ? 'origin' : skill)
  const tempo = skill === 'rhythm' ? accuracy(save, 'tempo') : null
  const weak =
    skill === 'key'
      ? weakest(save.weakSpots.key, 3)
      : skill === 'rhythm'
        ? weakest(save.weakSpots.subdivision, 3)
        : []
  const percent = (n: number) => `${Math.round(n * 100)}%`
  const summary = acc === null ? 'Not played yet' : `${percent(acc)} ${skill === 'unmask' ? 'of beats named' : 'accuracy'}`
  return (
    <section style={accent(skill)} className="flex flex-col gap-4 rounded-2xl bg-panel p-5 sm:last:odd:col-span-2">
      <div className="flex flex-col gap-2">
        <Meter value={acc} label={summary} />
        <p className="text-sm text-muted">
          {summary}
          {tempo !== null && `, tempo ${percent(tempo)}`}
        </p>
      </div>
      <Tape as="h2" className="self-start text-2xl">{SKILLS[skill].name}</Tape>
      <p className="text-pretty text-cream/90">{SKILLS[skill].pitch}</p>
      {weak.length > 0 && (
        <p className="text-sm text-pretty text-muted">
          Needs work: <span className="text-cream">{weak.join(', ')}</span>
        </p>
      )}
      <a href={`#/${skill}`} className={`${linkButton} mt-auto bg-(--accent) text-ink`}>Practice</a>
    </section>
  )
}

export function Home() {
  const save = useSave()
  return (
    <main className="flex flex-col gap-4">
      <DailyCard save={save} />
      <div className="grid gap-4 sm:grid-cols-2">
        {SKILL_IDS.map((skill) => <Channel key={skill} skill={skill} save={save} />)}
      </div>
    </main>
  )
}
