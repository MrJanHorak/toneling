import { CreatorFeedback } from '../components/Reactions'
import { useEffect, useState } from 'react'
import { useAccount } from '../account/account'
import { creatorWorks, listings, type Listing } from '../account/community'
import { Badge } from '../components/Badge'
import { Button, Tape } from '../components/ui'
import { decodeAssignment } from '../game/assignment'
import { useLocalDay } from '../useLocalDay'
import { creatorRecognition } from '../state/badges'

type Page = Awaited<ReturnType<typeof creatorWorks>>
type Snapshot = Page & { pick?: Listing; checked: boolean }

export function CreatorBadges() {
  const uid = useAccount().user?.uid
  const day = useLocalDay()
  return <main className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="text-3xl">Creator badges</Tape>
      <a className="underline" href="#/badges">My badges</a>
    </div>
    <p>Only you can see these badges. They reflect what you have published right now, including challenges you shared anonymously. Withdrawing a listing changes your progress.</p>
    {uid ? <CreatorShelf key={uid + day} uid={uid} day={day} /> :
      <a className="underline" href="#/account">Sign in to check your creator badges</a>}
    <a className="underline" href="#/challenge">Create or manage challenges</a>
  </main>
}

function CreatorShelf({ uid, day }: { uid: string; day: string }) {
  const [page, setPage] = useState<Snapshot>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState(false)
  const [revision, refresh] = useState(0)

  useEffect(() => {
    let active = true
    void load().finally(() => { if (active) setBusy(false) })
    async function load() {
      try {
        const result = await checkPage(uid, day)
        if (active) setPage(result)
      } catch { if (active) setError(true) }
    }
    return () => { active = false }
  }, [uid, day, revision])

  async function more() {
    if (!page?.cursor || busy) return
    setBusy(true)
    setError(false)
    try { setPage(await checkPage(uid, day, page)) }
    catch { setError(true) }
    finally { setBusy(false) }
  }

  return <>
    {page && <CreatorProgress {...page} />}
    {busy && <p role="status">Checking published challenges…</p>}
    {error && <p role="alert">Could not check all submissions. Try again.</p>}
    <div className="flex flex-wrap gap-2">
      {page?.cursor && <Button disabled={busy} onClick={() => void more()}>Check more submissions</Button>}
      <Button variant="quiet" disabled={busy} onClick={() => {
        setPage(undefined)
        setError(false)
        setBusy(true)
        refresh(n => n + 1)
      }}>Refresh creator badges</Button>
    </div>
    {page && page.rows.length > 0 && <CreatorFeedback rows={page.rows} />}
  </>
}

// Only fetch the bonus pool when the creator has a live, opted-in listing.
async function checkPage(uid: string, day: string, previous?: Snapshot): Promise<Snapshot> {
  const { rows, cursor } = await creatorWorks(uid, previous?.cursor)
  const combined = [...(previous?.rows ?? []), ...rows]
  if (previous?.checked || !combined.some(row => row.daily)) {
    return { rows: combined, cursor, pick: previous?.pick, checked: !!previous?.checked }
  }
  try {
    const { pick } = await listings(day)
    return { rows: combined, cursor, pick, checked: true }
  } catch {
    return { rows: combined, cursor, checked: false }
  }
}

export function CreatorProgress({ rows, cursor, pick, checked }: Snapshot) {
  const { count, awards, featured } = creatorRecognition(rows, pick)
  const unavailable = !checked && rows.some(row => row.daily)
  return <>
    <p className="font-semibold">{count} distinct published {count === 1 ? 'challenge' : 'challenges'}{cursor && ' found so far'}</p>
    {cursor && <p>Check more submissions to include the rest of your work.</p>}
    {featured && <a className="rounded-xl bg-panel p-4 font-semibold text-key underline wrap-anywhere" href={'#/a/' + featured.code}>
      Play today’s bonus · {decodeAssignment(featured.code)?.title || 'Untitled challenge'}
    </a>}
    <ul className="grid gap-3 sm:grid-cols-2">
      {awards.map(({ title, goal, earned }, i) => <li key={title} className="flex items-center gap-3 rounded-2xl bg-panel p-4">
        <Badge index={12 + i} earned={earned} className="w-20 shrink-0" />
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="text-sm text-muted">{goal}</p>
          <p className={earned ? 'text-good' : 'text-cream'}>{earned ? 'Earned' :
            i === 3 && unavailable ? 'Bonus unavailable · refresh to retry' :
            cursor ? 'Check remaining submissions' : i === 1 ? count + ' of 3' : 'Not earned'}</p>
        </div>
      </li>)}
    </ul>
    <p className="text-sm text-muted">Daily bonus permission makes a challenge eligible. Featured today lasts for the day your challenge is selected. Opting in is optional.</p>
  </>
}
