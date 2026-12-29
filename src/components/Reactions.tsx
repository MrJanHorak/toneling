import { useState } from 'react'
import { useAccount } from '../account/account'
import { original, type Listing } from '../account/community'
import { labels, loadReaction, loadTotals, reactions, setReaction, type Reaction, type Totals } from '../account/reactions'
import { decodeAssignment } from '../game/assignment'
import { Button } from './ui'

type Target = Pick<Listing, 'id' | 'code' | 'publishedAt'>

const marks = {
  love: <path d="M12 21C-6 10 5-2 12 6c7-8 18 4 0 15Z" fill="#ff8061" />,
  think: <path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM9 21h6" stroke="#f2b544" strokeWidth="2.5" fill="none" />,
  practice: <path d="M3 12h4l3-9 4 18 3-9h4" stroke="#5fcbb2" strokeWidth="3" strokeLinejoin="round" fill="none" />,
}

function Mark({ kind }: { kind: Reaction }) {
  return <svg className="w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">{marks[kind]}</svg>
}

export function ReactToChallenge({ target }: { target: Target }) {
  const uid = useAccount().user?.uid
  return uid ? <Picker key={uid + ':' + target.id} uid={uid} target={target} /> :
    <a className="inline-flex min-h-11 items-center underline" href="#/account">Sign in to react</a>
}

function Picker({ target, uid }: { target: Target; uid: string }) {
  const [current, setCurrent] = useState<Awaited<ReturnType<typeof loadReaction>>>()
  const [version, setVersion] = useState(target.publishedAt)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [open, setOpen] = useState(false)

  async function toggle() {
    if (open) { setOpen(false); return }
    setBusy(true)
    setMessage('')
    try {
      // A results link carries the listing ID, but the playable code can be edited.
      const live = target.publishedAt ? target : await original(target.id)
      if (!live?.publishedAt || live.code !== target.code) {
        setMessage('This challenge is no longer listed.')
        return
      }
      setVersion(live.publishedAt)
      setCurrent(await loadReaction(uid, target.id, live.publishedAt))
      setOpen(true)
    } catch { setMessage('Could not load your reaction. Try again.') }
    finally { setBusy(false) }
  }

  async function choose(choice: Reaction | null) {
    if (!version || busy) return
    setBusy(true)
    setMessage('')
    try {
      await setReaction(uid, target.id, version, choice)
      setCurrent({ own: false, choice })
      setMessage(choice ? 'Reaction saved.' : 'Reaction removed.')
    } catch { setMessage('Could not save. Check your connection and refresh the listing.') }
    finally { setBusy(false) }
  }

  return <div className="w-full">
    <button className="min-h-11 font-semibold underline" type="button" aria-expanded={open} disabled={busy}
      onClick={() => void toggle()}>
      {busy ? 'Updating…' : open ? 'Close reactions' : current?.choice ? labels[current.choice] + ' · Change' : 'React to this challenge'}
    </button>
    {open && current && (current.own ? <a href="#/creator-badges" className="block underline">See feedback on your own work</a> :
      <div className="flex flex-col gap-2 rounded-xl bg-desk p-3">
        <p className="text-sm text-muted">Choose one. The creator sees totals only.</p>
        {reactions.map(kind => <Button key={kind} disabled={busy} aria-pressed={current.choice === kind}
          className="justify-start gap-2 flex-wrap aria-pressed:ring-2 aria-pressed:ring-key" onClick={() => void choose(kind)}>
          <Mark kind={kind} />{labels[kind]}{current.choice === kind && ' ✓'}
        </Button>)}
        {current.choice && <Button variant="quiet" disabled={busy} onClick={() => void choose(null)}>Remove reaction</Button>}
      </div>)}
    {message && <p role="status" className="text-sm">{message}</p>}
  </div>
}

export function FeedbackTotals({ totals }: { totals: Totals }) {
  return <dl className="flex flex-wrap gap-x-5 gap-y-2">
    {reactions.map(kind => <div key={kind} className="flex gap-2">
      <dt className="flex items-center gap-1"><Mark kind={kind} />{labels[kind]}</dt>
      <dd className="font-bold">{totals[kind]}</dd>
    </div>)}
  </dl>
}

function FeedbackRow({ item }: { item: Listing }) {
  const [totals, setTotals] = useState<Totals>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function check() {
    setBusy(true)
    setError(false)
    try { setTotals(await loadTotals(item.id)) }
    catch { setTotals(undefined); setError(true) }
    finally { setBusy(false) }
  }
  const title = decodeAssignment(item.code)?.title || 'Untitled challenge'
  return <li className="rounded-xl bg-panel p-3">
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <a className="wrap-anywhere underline" href={'#/a/' + item.code}>{title}</a>
      <Button variant="quiet" disabled={busy} onClick={() => void check()}>
        {busy ? 'Checking…' : totals ? 'Refresh totals' : 'Show totals'}<span className="sr-only"> for {title}</span>
      </Button>
    </div>
    <div role="status">
      {error && <p>Could not check reactions. Refresh your published challenges and try again.</p>}
      {totals && <FeedbackTotals totals={totals} />}
    </div>
  </li>
}

export function CreatorFeedback({ rows }: { rows: Listing[] }) {
  return <section className="flex flex-col gap-2">
    <h2 className="font-tape text-2xl">Player reactions</h2>
    <p className="text-sm text-muted">Totals appear here for you, without player names. Each player can leave one reaction per listing.</p>
    <ul className="flex flex-col gap-2">{rows.map(item => <FeedbackRow key={item.id} item={item} />)}</ul>
  </section>
}
