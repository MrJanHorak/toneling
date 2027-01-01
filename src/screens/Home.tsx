import { engine } from '../audio/engine'
import { PitchFiveCard, PitchFivePracticeCard } from './PitchFiveCard'
import { ChallengeArt } from '../components/ChallengeArt'
import { useAccount } from '../account/account'
import { ProgressBackup } from './ProgressBackup'
import { Toneling } from '../components/Toneling'
import { ATLAS } from '../content/atlas'
import { Meter, Tape, accent, formatPoints } from '../components/ui'
import { DAILY_ROUNDS, localDay } from '../game/daily'
import type { Skill } from '../game/prompts'
import { accuracy, activeStreak, dailyTotals } from '../state/save'
import type { SaveData } from '../state/save'
import { useSave } from '../state/store'
import { comebackCount } from '../game/comebackQueue'
import { SKILLS, SKILL_IDS } from './skills'

const unlockAudio = () => {
  if (engine.getStatus() !== 'ready') void engine.unlock()
}

const linkButton =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold hover:brightness-110'

function DailyCard({ save }: { save: SaveData }) {
  const today = localDay()
  const totals = dailyTotals(save, today)
  const streak = activeStreak(save, today)
  const done = totals.length >= DAILY_ROUNDS
  const score = formatPoints(totals.reduce((a, b) => a + b, 0))
  return (
    <section className="flex h-full flex-col items-center gap-5 rounded-2xl bg-panel p-6 sm:flex-row sm:gap-8 sm:p-8">
      {done ? <ChallengeArt kind="trophy" className="w-32 shrink-0 sm:w-40" />
        : <Toneling mood="ready" className="w-32 shrink-0 sm:w-40" />}
      <div className="flex h-full flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
        <Tape as="h1" className="text-3xl sm:text-4xl">Toneling Daily</Tape>
        <p className="max-w-prose text-pretty text-cream/90">
          {done
            ? `Finished with ${score} of 25,000. New rounds arrive tomorrow.`
            : totals.length > 0
              ? `${totals.length} of ${DAILY_ROUNDS} rounds done, ${score} points so far.`
              : 'Five rounds in about five minutes. Listen closely and trust your ear.'}
        </p>
        <div className="mt-auto flex flex-col items-center gap-2 pt-1 sm:items-start">
          <a href="#/daily" onClick={unlockAudio} className={`${linkButton} bg-key px-6 text-ink`}>
            {done ? 'See today’s results' : totals.length > 0 ? 'Continue today’s rounds' : 'Start today’s five rounds'}
          </a>
          <p className="min-h-6 text-sm font-semibold">
            {streak > 0 && (
              <>
                {streak}-day streak
                {save.streak.best > streak && (
                  <span className="font-normal text-muted"> (best {save.streak.best})</span>
                )}
                {(save.streak.freezes ?? 0) > 0 && (
                  <span className="ml-2 rounded-full bg-tuner/20 px-2.5 py-0.5 text-xs font-semibold text-tuner">
                    {save.streak.freezes} {save.streak.freezes === 1 ? 'freeze' : 'freezes'}
                  </span>
                )}
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  )
}

/** Shown only while something is waiting to be made good. */
function ComebackCard({ count }: { count: number }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-panel p-5">
      <div className="flex flex-col gap-2">
        <Tape as="h2" className="self-start text-2xl">Review</Tape>
        <p className="max-w-prose text-pretty text-cream/90">
          {count === 1 ? 'One thing you missed is' : `${count} things you missed are`} waiting. Get each
          one right twice and it leaves the queue.
        </p>
      </div>
      <a href="#/comebacks" onClick={unlockAudio} className={`${linkButton} bg-raised ring-1 ring-line ring-inset`}>Start review</a>
    </section>
  )
}

const ATLAS_COUNTRY_COUNT = new Set(ATLAS.map((t) => t.originCountryIso)).size

/** One mode as a compact channel strip: level meter on top, tape label, faceplate notes. */
function Channel({ skill, save }: { skill: Skill; save: SaveData }) {
  const acc = accuracy(save, SKILLS[skill].score)
  const tempo = skill === 'rhythm' ? accuracy(save, 'tempo') : null
  const percent = (n: number) => `${Math.round(n * 100)}%`
  const summary = acc === null ? 'Not played yet' : `${percent(acc)} ${skill === 'unmask' ? 'of beats named' : 'accuracy'}`
  const atlasRounds = save.skills.origin.rounds
  return (
    <section style={accent(skill)} className="flex flex-col gap-3 rounded-2xl bg-panel p-4">
      <div className="flex flex-col gap-1.5">
        <Meter value={acc} label={summary} />
        <p className="text-xs text-muted">
          {summary}
          {tempo !== null && `, tempo ${percent(tempo)}`}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Tape as="h3" className="text-lg">{SKILLS[skill].name}</Tape>
        <ChallengeArt kind={skill} className="w-1/4 max-w-20 shrink-0" />
      </div>
      <p className="text-sm text-pretty text-cream/90">{SKILLS[skill].pitch}</p>
      {skill === 'atlas' && (
        <p className="text-xs text-muted">
          {ATLAS.length} tunes · {ATLAS_COUNTRY_COUNT} countries
          {atlasRounds > 0 && ` · ${atlasRounds} played`}
        </p>
      )}
      <a href={`#/${skill}`} onClick={unlockAudio} className={`${linkButton} mt-auto bg-(--accent) text-sm text-ink`}>Practice</a>
    </section>
  )
}

export function Home() {
  const account = useAccount()
  const save = useSave()
  const comebacks = comebackCount(save)
  const isNewPlayer = Object.values(save.skills).every((s) => s.rounds === 0)
  return (
    <main className="flex flex-col gap-8">
      <section aria-labelledby="home-today" className="flex flex-col gap-3">
        <h2 id="home-today" className="text-xs font-bold tracking-wider text-muted uppercase">Today</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <DailyCard save={save} />
          <PitchFiveCard />
        </div>
      </section>

      <section aria-labelledby="home-learning" className="flex flex-col gap-3">
        <h2 id="home-learning" className="text-xs font-bold tracking-wider text-muted uppercase">Continue learning</h2>
        <div className={comebacks > 0 ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-panel p-5">
            <div className="flex flex-col gap-2">
              {isNewPlayer && (
                <span className="self-start rounded-full bg-key/20 px-2.5 py-0.5 text-xs font-semibold text-key">
                  New here? Start here
                </span>
              )}
              <Tape as="h3" className="self-start text-2xl">Learning path</Tape>
              <p className="max-w-prose text-pretty text-cream/90">Start with the basics and build toward full-scale melodies and syncopation, one short lesson at a time.</p>
            </div>
            <a href="#/path" onClick={unlockAudio} className={`${linkButton} bg-key text-ink`}>Explore the path</a>
          </section>
          {comebacks > 0 && <ComebackCard count={comebacks} />}
        </div>
      </section>

      <section aria-labelledby="home-practice" className="flex flex-col gap-3">
        <h2 id="home-practice" className="text-xs font-bold tracking-wider text-muted uppercase">Free practice</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SKILL_IDS.map((skill) => <Channel key={skill} skill={skill} save={save} />)}
          <PitchFivePracticeCard />
        </div>
      </section>

      {!account.user && (
        <details className="group border-t border-line pt-3">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-muted hover:text-cream">
            <span>Guest progress backup &amp; restore</span>
            <span aria-hidden="true" className="text-xs transition-transform group-open:rotate-180">▾</span>
          </summary>
          <div className="mt-3">
            <ProgressBackup />
          </div>
        </details>
      )}
    </main>
  )
}
