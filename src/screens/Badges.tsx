import { useAccount } from '../account/account'
import { appLink } from '../components/ShareCard'
import { ShareText } from '../components/ShareText'
import { useLocalDay } from '../useLocalDay'
import { Badge } from '../components/Badge'
import { ChallengeArt } from '../components/ChallengeArt'
import { Tape } from '../components/ui'
import { themes, weekly } from '../game/weekly'
import { canWear, looks, seasonalLook } from '../state/wardrobe'
import { badgeBook } from '../state/badges'
import { useSave } from '../state/store'



const pinIndex = (title: string) => themes.findIndex(theme => theme.title === title)
const date = (day: string) => new Date(day).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })

export function WeeklyChallenge({ onShelf = false }: { onShelf?: boolean }) {
  const save = useSave()
  const week = weekly(useLocalDay())
  const earned = save.weeks.includes(week.monday)
  const accessory = seasonalLook(week.monday)
  const reward = looks[accessory].name
  const run = save.assignments.find(a => a.code === week.code)
  const played = (run?.replay ?? run?.totals)?.length ?? 0
  return <section className="rounded-2xl bg-panel p-4 ring-1 ring-sequence/50">
    <div className="flex items-center gap-3 sm:gap-5">
      <div className="relative w-1/4 max-w-36 shrink-0">
        <ChallengeArt kind={week.skill} className="w-full" />
        <Badge index={pinIndex(week.title)} className="absolute -right-1 -bottom-2 w-2/5" />
      </div>
      <div>
        <p className="text-sm font-semibold text-sequence">Weekly challenge · {date(week.monday)} – {date(week.sunday)}</p>
        <h2 className="font-tape text-3xl">{week.title}</h2>
        <p className="text-sm">{earned ? 'Pin earned! A fresh challenge arrives Monday.' :
          <>Finish all three rounds by Sunday to earn this pin{!canWear(save, accessory) && <> and unlock <a className="font-semibold text-key underline" href="#/wardrobe">{reward}</a></>}. Any score counts.</>}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4">
          <a className="inline-flex min-h-11 items-center rounded-lg bg-sequence px-4 font-bold text-ink" href={'#/a/' + week.code}>
            {played === 3 ? 'Results & replay' : played ? 'Continue · ' + played + '/3' : 'Play weekly challenge'}
          </a>
          {typeof location !== 'undefined' && <ShareText compact label="Share challenge" text={appLink() + '#/a/' + week.code} />}
          {!onShelf && false}
        </div>
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 border-t border-line pt-2 text-sm">
      <p><strong>Creator prompt</strong> · {week.prompt}</p>
      <a className="inline-flex min-h-11 items-center font-semibold underline" href="#/challenge">Create a challenge →</a>
    </div>
  </section>
}

export function WeeklyReward({ code, preview = false }: { code: string; preview?: boolean }) {
  const signedIn = !!useAccount().user
  const save = useSave()
  const week = weekly(useLocalDay())
  const monday = /^1\.week(\d{4})(\d{2})(\d{2})\./.exec(code)
  if (!monday) return null
  const start = monday.slice(1).join('-')
  if (!Number.isFinite(Date.parse(start))) return null
  const set = weekly(start)
  if (set.code !== code) return null
  const earned = save.weeks.includes(start)
  const current = week.code === code
  return <div className="flex items-center gap-3 rounded-xl bg-raised px-3 py-2">
    <Badge index={pinIndex(set.title)} earned={earned} className="w-16 shrink-0" />
    <div>
      <p className="font-bold">{earned ? set.title + ' pin earned' : current ?
        (preview ? 'Finish by Sunday to earn this week’s pin.' : 'Replay all three rounds this week to earn the pin.') : 'Outside the event week · practice only'}</p>
      {earned && signedIn && <a className="underline" href="#/badges">See my badges</a>}
      {!current && !earned && <a className="underline" href="#/community">This week’s challenge</a>}
    </div>
  </div>
}

export function Badges() {
  const signedIn = !!useAccount().user
  const save = useSave()
  if (!signedIn) return <main className="mx-auto flex max-w-lg flex-col gap-4 rounded-2xl bg-panel p-6">
    <Tape as="h1" className="self-start text-3xl">My badges</Tape>
    <p className="text-pretty text-cream/90">Sign in to view your badges and weekly pins in your profile.</p>
    <a className="inline-flex min-h-11 items-center self-start rounded-lg bg-key px-5 font-semibold text-ink hover:brightness-110" href="#/account">Sign in</a>
  </main>
  const { weeklyPins, achievements } = badgeBook(save)
  const earned = weeklyPins.filter(p => p.earned).length + achievements.filter(a => a.value >= a.target).length
  return <main className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="text-3xl">My badges</Tape>
      <a className="underline" href="#/creator-badges">Creator badges</a>
      <a className="underline" href="#/community">Back to Community</a>
    </div>
    <p className="text-lg font-bold">{earned} of {weeklyPins.length + achievements.length} earned · {save.weeks.length} {save.weeks.length === 1 ? 'week' : 'weeks'} completed</p>
    <WeeklyChallenge onShelf />
    <h2 className="font-tape text-3xl">Weekly pins</h2>
    <p>Earn one pin per theme. Missed a week? Each theme returns every six weeks with new rounds.</p>
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {weeklyPins.map((pin, i) => <li key={pin.title} className="flex flex-col items-center rounded-2xl bg-panel p-3 text-center">
        <Badge index={i} earned={pin.earned} />
        <strong>{pin.title}</strong>
        <span className={pin.earned ? 'text-good' : 'text-muted'}>{pin.earned ? 'Earned' : 'Not earned yet'}</span>
      </li>)}
    </ul>
    <h2 className="font-tape text-3xl">Achievements</h2>
    <ul className="grid gap-3 sm:grid-cols-2">
      {achievements.map(({ title, goal, value, target }, i) => <li key={title} className="flex items-center gap-3 rounded-2xl bg-panel p-3">
        <Badge index={weeklyPins.length + i} earned={value >= target} className="w-18 shrink-0" />
        <div>
          <strong>{title}</strong>
          <p className="text-sm text-muted">{goal}</p>
          {value >= target ? <span className="text-good">Earned</span> : <span>{value} of {target}</span>}
        </div>
      </li>)}
    </ul>
    <a href="#/wardrobe" className="underline">Dress Toneling</a>
  </main>
}
