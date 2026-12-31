import { Tape, formatPoints } from '../components/ui'
import { DAILY_ROUNDS, localDay } from '../game/daily'
import { LESSON_GOAL, recommendedLesson } from '../game/path'
import { MAX_ROUND } from '../game/scoring'
import { activeStreak } from '../state/save'
import { useSave } from '../state/store'
import { comebackCount } from '../game/comebackQueue'

const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
const linkStyle = 'inline-flex min-h-11 items-center self-start font-semibold underline decoration-line underline-offset-4 hover:decoration-cream'
const maxDailyScore = DAILY_ROUNDS * MAX_ROUND

export function AccountProgress() {
  const save = useSave()
  const lesson = recommendedLesson(save.path)
  const rounds = lesson ? (save.path[lesson.id] ?? 0) : 0
  const comebacks = comebackCount(save)
  const streak = activeStreak(save, localDay())
  const completed = [...save.history]
  const { day: dailyDay, totals: dailyTotals } = save.daily
  // Older saves can have a completed daily without an entry in the history.
  if (dailyDay && dailyTotals.length === DAILY_ROUNDS && !completed.some(({ day }) => day === dailyDay)) {
    completed.push({ day: dailyDay, totals: dailyTotals, streak: save.streak.current })
  }
  const recent = completed
    .map((result) => ({ ...result, timestamp: Date.parse(`${result.day}T00:00:00Z`) }))
    .filter(({ timestamp }) => Number.isFinite(timestamp))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 7)

  return (
    <section aria-labelledby="account-progress" className="flex flex-col gap-4">
      <Tape as="h2" className="self-start text-2xl"><span id="account-progress">Your practice</span></Tape>
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-xl bg-desk p-4">
          <h3 className="text-sm font-semibold text-muted">Next lesson</h3>
          {lesson ? <>
            <p className="text-lg font-semibold">{lesson.title}</p>
            <p className="text-sm text-muted">{rounds} of {LESSON_GOAL} successful rounds</p>
            <a href={`#/path/${lesson.id}`} className={`${linkStyle} mt-auto`}>{rounds ? 'Continue lesson' : 'Start lesson'}</a>
          </> : <>
            <p className="text-lg font-semibold">Learning path complete</p>
            <a href="#/path" className={`${linkStyle} mt-auto`}>Revisit lessons</a>
          </>}
        </section>
        <section className="flex flex-col gap-2 rounded-xl bg-desk p-4">
          <h3 className="text-sm font-semibold text-muted">Comebacks</h3>
          {comebacks > 0 ? <>
            <p className="text-lg font-semibold">{comebacks} {comebacks === 1 ? 'item' : 'items'} to revisit</p>
            <a href="#/comebacks" className={`${linkStyle} mt-auto`}>Practice Comebacks</a>
          </> : <p>No Comebacks waiting.</p>}
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-xl bg-desk p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h3 className="text-lg font-semibold">Daily Practice</h3>
          <a href="#/daily" className={linkStyle}>Open Daily Practice</a>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-panel p-3">
            <dt className="text-sm text-muted">Current streak</dt>
            <dd className="text-xl font-semibold">{streak} {streak === 1 ? 'day' : 'days'}</dd>
          </div>
          <div className="rounded-lg bg-panel p-3">
            <dt className="text-sm text-muted">Best streak</dt>
            <dd className="text-xl font-semibold">{save.streak.best} {save.streak.best === 1 ? 'day' : 'days'}</dd>
          </div>
        </dl>
        <div>
          <h4 className="font-semibold">Recent scores</h4>
          {recent.length === 0 ? <p className="mt-1 text-sm text-muted">Finish a Daily Practice to see your score here.</p> : <>
            <p className="mt-1 text-sm text-muted">Completed dailies, out of {formatPoints(maxDailyScore)} points</p>
            <ul className="mt-2">
              {recent.map(({ day, totals, timestamp }) => {
                const score = totals.reduce((sum, points) => sum + points, 0)
                return (
                  <li key={day} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-line py-2 text-sm">
                    <time dateTime={day} className="text-cream/90">{dateLabel.format(timestamp)}</time>
                    <span className="font-semibold tabular-nums">{formatPoints(score)}</span>
                    <span aria-hidden="true" className="col-span-2 h-1 overflow-hidden rounded-full bg-raised">
                      <span className="block h-full rounded-full bg-key" style={{ width: `${score / maxDailyScore * 100}%` }} />
                    </span>
                  </li>
                )
              })}
            </ul>
          </>}
        </div>
      </section>
    </section>
  )
}
