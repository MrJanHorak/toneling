import type { QueryDocumentSnapshot } from 'firebase/firestore'
import { type SubmissionStatus, creatorName, validHandle, submissions, submit, withdraw } from '../account/community'
import { requiresMic } from '../game/community'
import { useEffect, useState } from 'react'
import { deleteChallenge, listChallenges, saveChallenge, type SavedChallenge } from '../account/challenges'
import { ShareText } from '../components/ShareText'
import { Button, Tape } from '../components/ui'
import { roundCount, type Assignment } from '../game/assignment'

export function ChallengeLibrary({ uid, code, linkFor, onLoad, source }: {
  uid: string
  code: string
  linkFor: (savedCode: string) => string
  source?: string
  onLoad: (assignment: Assignment, source?: string) => void
}) {
  const [challenges, setChallenges] = useState<SavedChallenge[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [submitted, setSubmitted] = useState<Map<string, SubmissionStatus> | null>(null)
  const [cursor, setCursor] = useState<QueryDocumentSnapshot>()
  const [selected, setSelected] = useState('')
  const [alias, setAlias] = useState('')
  const [reserved, setReserved] = useState('')
  const [credit, setCredit] = useState(false)
  const [remix, setRemix] = useState(false)
  const [daily, setDaily] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void creatorName(uid).then(name => {
      if (active && name) { setAlias(name); setReserved(name) }
    }).catch(() => {})
    void listChallenges(uid).then(async ({ rows, cursor }) => {
      const sharing = await submissions(uid, rows.map(item => item.id)).catch(() => null)
      if (!active) return
      setSubmitted(sharing)
      setCursor(cursor)
      setChallenges(rows)
      setLoadState('ready')
    }).catch(() => { if (active) setLoadState('error') })
    return () => { active = false }
  }, [uid, attempt])

  async function load(more: boolean) {
    setBusy(true)
    setError('')
    setNotice('')
    setSelected('')
    try {
      const page = more ? await listChallenges(uid, cursor) : undefined
      const items = page ? [...challenges, ...page.rows] : challenges
      const subset = page && submitted ? page.rows : items
      const sharing = await submissions(uid, subset.map(item => item.id)).catch(() => null)
      setSubmitted(sharing && page && submitted ? new Map([...submitted, ...sharing]) : sharing)
      if (page) {
        setChallenges(items)
        setCursor(page.cursor)
      }
    } catch { setError('Could not load older challenges. Try again.') }
    finally { setBusy(false) }
  }

  async function share(item: SavedChallenge, remove: boolean) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const permissions = { handle: credit ? alias : '', remix, daily: daily && !requiresMic(item.code) }
      if (remove) await withdraw(item.id)
      else {
        await submit(uid, { ...item, ...permissions })
        if (credit) setReserved(alias)
      }
      setSubmitted(previous => {
        const updated = new Map(previous)
        if (remove) updated.delete(item.id)
        else updated.set(item.id, { published: false, ...permissions })
        return updated
      })
      setSelected('')
      setNotice(remove ? 'Withdrawn. Existing links still work.' : 'Sent for review. Only approved challenges appear publicly.')
    } catch {
      setError(item.source ? 'Could not update sharing. Check that the original still allows remixes and your alias is available.'
        : 'Could not update sharing. Check your connection and refresh status. A new alias may already be taken.')
    } finally { setBusy(false) }
  }

  async function save() {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const challenge = await saveChallenge(uid, code, source)
      setChallenges((items) => [challenge, ...items])
      setNotice('Challenge saved to your account.')
    } catch {
      setError(source ? 'Could not save this remix. Check your connection and whether the original is still available for remixing.' : 'Could not save the challenge. Your draft is still here. Try again when connected.')
    } finally { setBusy(false) }
  }

  async function remove(challenge: SavedChallenge) {
    if (!window.confirm(`Remove “${challenge.assignment.title || 'Untitled challenge'}” from your library? Shared links will still work.`)) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await deleteChallenge(uid, challenge.id)
      setChallenges((items) => items.filter(({ id }) => id !== challenge.id))
      setNotice('Challenge removed from your library.')
    } catch {
      setError('Could not remove the challenge. Try again when connected.')
    } finally { setBusy(false) }
  }

  const alreadySaved = challenges.some((challenge) => challenge.code === code)
  return (
    <section aria-labelledby="challenge-library" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h2" className="text-2xl"><span id="challenge-library">Saved challenges</span></Tape>
        <Button variant="primary" disabled={busy || loadState !== 'ready' || alreadySaved || !code} onClick={() => void save()}>
          {alreadySaved ? 'Challenge saved' : 'Save this challenge'}
        </Button>
      </div>
      <p className="text-sm text-muted">Saved challenges start private. Copy a link for friends or choose Share with Community to request a public listing. Refresh to see whether a submission is pending or published. Withdraw it before removing your saved copy.</p>
      {reserved && <a className="w-fit underline" href={'#/creator/' + reserved}>My public page · @{reserved}</a>}
      {loadState === 'loading' && <p role="status">Loading saved challenges…</p>}
      {loadState === 'error' && <div className="flex flex-wrap items-center gap-3">
        <p role="alert">Could not open your challenge library.</p>
        <Button onClick={() => { setLoadState('loading'); setAttempt((count) => count + 1) }}>Try again</Button>
      </div>}
      {loadState === 'ready' && challenges.length === 0 && <p>No saved challenges yet.</p>}
      {loadState === 'ready' && challenges.length > 0 && <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy} variant="quiet" onClick={() => void load(false)}>Refresh sharing status</Button>
        <a className="inline-flex min-h-11 items-center underline" href="#/creator-badges">Creator badges and reactions</a>
        {!submitted && <p role="alert">Sharing status unavailable. Refresh to check before sharing or removing a challenge.</p>}
      </div>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {challenges.length > 0 && <ul className="flex flex-col gap-2">
        {challenges.map((challenge) => (
          <li key={challenge.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-desk p-3">
            <div className="min-w-0">
              <p className="font-semibold wrap-break-word">{challenge.assignment.title || 'Untitled challenge'}</p>
              <p className="text-sm text-muted">{roundCount(challenge.assignment.parts)} {roundCount(challenge.assignment.parts) === 1 ? 'round' : 'rounds'}</p>
              {challenge.source && <a className="underline" href={'#/original/' + challenge.source}>Remix source</a>}
              <SharingLabel status={submitted ? submitted.get(challenge.id) : null} />
            </div>
            <div className="flex min-w-0 flex-wrap items-start gap-2">
              <Button disabled={busy} onClick={() => onLoad(challenge.assignment, challenge.source)}>Load a copy</Button>
              <ShareText label="Copy link" text={linkFor(challenge.code)} />
              {submitted && (submitted.has(challenge.id)
                ? <Button disabled={busy} onClick={() => void share(challenge, true)}>Withdraw from Community</Button>
                : <Button disabled={busy} onClick={() => { setSelected(challenge.id); setDaily(false); setCredit(false); setRemix(false); setAlias(reserved) }}>Share with Community</Button>)}
              {selected === challenge.id && <div className="flex max-w-sm flex-col gap-2 text-sm">
                <p>After review, anyone can see the title, play and pass on this link. Leave out personal details. Only submit work you can share. Your account name stays private.</p>
                <label><input type="checkbox" checked={credit} onChange={e => setCredit(e.target.checked)} /> Credit me on my public creator page</label>
                {credit && <label>Public alias
                  <input className="mt-1 min-h-11 w-full rounded-lg bg-raised px-2" value={alias} disabled={!!reserved || busy}
                    maxLength={20} autoComplete="off" onChange={e => setAlias(e.target.value.toLowerCase())} />
                  {!reserved && <span>Use 3–20 lowercase letters, digits or underscores. Start with a letter. Choose a nickname without personal details. Submitting reserves this alias permanently.</span>}
                </label>}
                <label><input type="checkbox" checked={remix} onChange={e => setRemix(e.target.checked)} /> Allow others to edit a copy and submit a credited remix</label>
                {!requiresMic(challenge.code) && <label><input type="checkbox" checked={daily} onChange={e => setDaily(e.target.checked)} /> Also allow daily bonus selection</label>}
                <Button disabled={busy || (credit && !validHandle(alias))} onClick={() => void share(challenge, false)}>Submit for review</Button>
                <Button disabled={busy} variant="quiet" onClick={() => setSelected('')}>Cancel</Button>
              </div>}
              <Button variant="quiet" disabled={busy || !submitted || submitted.has(challenge.id)} aria-label={`Remove ${challenge.assignment.title || 'untitled challenge'}`} onClick={() => void remove(challenge)}>Remove</Button>
            </div>
          </li>
        ))}
      </ul>}
      {cursor && <Button disabled={busy} onClick={() => void load(true)}>Load older challenges</Button>}
    </section>
  )
}

export function SharingLabel({ status }: { status: SubmissionStatus | null | undefined }) {
  const label = status === null ? 'Status unavailable' : !status ? 'Private' : status.published ? 'Published' : 'Pending review'
  return <p className="text-sm font-semibold">{label}{status?.handle && (status.published
    ? <a className="underline" href={'#/creator/' + status.handle}> @{status.handle}</a>
    : ' @' + status.handle)}{status?.remix && ' · Remixes allowed'}{status?.daily && ' · Daily bonus allowed'}</p>
}
