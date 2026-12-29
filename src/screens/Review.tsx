import { useEffect, useState } from 'react'
import { dismiss, isModerator, publish, reviewQueue, withdraw, type Queue, type ReviewItem } from '../account/community'
import { Button } from '../components/ui'
import { decodeAssignment, namedChallenge } from '../game/assignment'

type Page = Awaited<ReturnType<typeof reviewQueue>>
type Action = 'Approve' | 'Remove' | 'Dismiss report'

export function Review({ uid, refresh }: { uid: string; refresh: () => void }) {
  const [allowed, setAllowed] = useState(false)
  const [open, setOpen] = useState(false)
  const [queue, setQueue] = useState<Queue>('submissions')
  const [version, reload] = useState(0)
  useEffect(() => {
    let active = true
    void isModerator(uid).then(value => { if (active) setAllowed(value) }).catch(() => setAllowed(false))
    return () => { active = false }
  }, [uid])
  if (!allowed) return null
  return <details className="rounded-xl bg-panel p-4" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer">Moderator review</summary>
    {open && <>
      <p className="my-3 text-sm">Open a challenge in a new tab to check the public username, title, content and playability. For a remix, compare the original and check that the credit is correct before approving. Removing a submission also removes its listing. Dismissing a report leaves the listing unchanged.</p>
      <div className="flex flex-wrap gap-2">
        {(['submissions', 'reports'] as const).map(tab =>
          <button key={tab} aria-pressed={queue === tab} className="min-h-11 rounded-lg bg-raised px-3 capitalize aria-pressed:bg-key aria-pressed:text-ink"
            onClick={() => setQueue(tab)}>{tab}</button>)}
        <Button variant="quiet" onClick={() => reload(v => v + 1)}>Refresh queue</Button>
      </div>
      <ReviewList key={queue + version} uid={uid} queue={queue} refresh={refresh} />
    </>}
  </details>
}

function ReviewList({ uid, queue, refresh }: { uid: string; queue: Queue; refresh: () => void }) {
  const [page, setPage] = useState<Page>({ rows: [], cursor: undefined })
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void reviewQueue(uid, queue).then(data => { if (active) setPage(data) })
      .catch(() => { if (active) setError('Review queue unavailable. Try Refresh queue.') })
      .finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [uid, queue])

  async function older() {
    setBusy(true)
    setError('')
    try {
      const next = await reviewQueue(uid, queue, page.cursor)
      setPage({ rows: [...page.rows, ...next.rows], cursor: next.cursor })
    } catch { setError('Could not load older items. Try again.') }
    finally { setBusy(false) }
  }

  async function decide(item: ReviewItem, action: Action) {
    if (action === 'Approve' && !window.confirm('Publish this challenge for everyone?')) return
    if (action === 'Remove' && !window.confirm('Remove this submission, listing and any report?')) return
    setBusy(true)
    setError('')
    try {
      if (action === 'Approve') await publish(item)
      else if (action === 'Remove') await withdraw(item.id, true)
      else await dismiss(item.id)
      setPage({ ...page, rows: action === 'Approve'
        ? page.rows.map(row => row.id === item.id ? { ...row, published: true } : row)
        : page.rows.filter(row => row.id !== item.id) })
      if (action !== 'Dismiss report') refresh()
    } catch { setError('Review failed. Refresh the queue and check the submission.') }
    finally { setBusy(false) }
  }

  return <div className="mt-3">
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Updating review queue…</p>}
    {!busy && !error && !page.rows.length && !page.cursor && <p>No {queue} to show.</p>}
    {page.rows.map(item => {
      const challenge = decodeAssignment(item.code)
      return <div key={item.id} className="flex flex-wrap items-center gap-3 border-t border-line py-3">
        {item.missing ? 'Submission withdrawn' : challenge
          ? <a className="min-w-0 underline wrap-break-word" target="_blank" rel="noopener" href={'#/a/' + item.code}>{challenge.title || 'Untitled challenge'} ↗</a>
          : 'Invalid submission'}
        {item.handle && <span>Credit @{item.handle}</span>}
        {item.remix && <span>Remixes allowed</span>}
        {item.source && <a className="underline" href={'#/original/' + item.source} target="_blank" rel="noopener">Check original ↗</a>}
        {item.daily && 'Daily bonus allowed'}
        {item.published && 'Published'}
        {queue === 'reports'
          ? <Button disabled={busy} onClick={() => void decide(item, 'Dismiss report')}>Dismiss report</Button>
          : !item.published && (!item.handle || !challenge || !namedChallenge(challenge.title)
            ? 'Needs a title and username. Remove so the creator can resubmit.'
            : item.own ? 'Needs another reviewer'
            : <Button disabled={busy || !challenge} onClick={() => void decide(item, 'Approve')}>Approve</Button>)}
        {!item.missing && <Button disabled={busy} onClick={() => void decide(item, 'Remove')}>Remove</Button>}
      </div>
    })}
    {page.cursor && <Button disabled={busy} onClick={() => void older()}>Load older {queue}</Button>}
  </div>
}
