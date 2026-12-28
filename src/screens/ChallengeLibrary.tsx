import { useEffect, useState } from 'react'
import { deleteChallenge, listChallenges, saveChallenge, type SavedChallenge } from '../account/challenges'
import { ShareText } from '../components/ShareText'
import { Button, Tape } from '../components/ui'
import { roundCount, type Assignment } from '../game/assignment'

export function ChallengeLibrary({ uid, code, linkFor, onLoad }: {
  uid: string
  code: string
  linkFor: (savedCode: string) => string
  onLoad: (assignment: Assignment) => void
}) {
  const [challenges, setChallenges] = useState<SavedChallenge[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void listChallenges(uid).then((items) => {
      if (!active) return
      setChallenges(items)
      setLoadState('ready')
    }).catch(() => { if (active) setLoadState('error') })
    return () => { active = false }
  }, [uid, attempt])

  async function save() {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const challenge = await saveChallenge(uid, code)
      setChallenges((items) => [challenge, ...items])
      setNotice('Challenge saved to your account.')
    } catch {
      setError('Could not save the challenge. Your draft is still here. Try again when connected.')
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
      <p className="text-sm text-muted">Keep challenges in your account to share again or load a copy into the builder.</p>
      {loadState === 'loading' && <p role="status">Loading saved challenges…</p>}
      {loadState === 'error' && <div className="flex flex-wrap items-center gap-3">
        <p role="alert">Could not open your challenge library.</p>
        <Button onClick={() => { setLoadState('loading'); setAttempt((count) => count + 1) }}>Try again</Button>
      </div>}
      {loadState === 'ready' && challenges.length === 0 && <p>No saved challenges yet.</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {challenges.length > 0 && <ul className="flex flex-col gap-2">
        {challenges.map((challenge) => (
          <li key={challenge.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-desk p-3">
            <div className="min-w-0">
              <p className="font-semibold wrap-break-word">{challenge.assignment.title || 'Untitled challenge'}</p>
              <p className="text-sm text-muted">{roundCount(challenge.assignment.parts)} rounds</p>
            </div>
            <div className="flex flex-wrap items-start gap-2">
              <Button disabled={busy} onClick={() => onLoad(challenge.assignment)}>Load a copy</Button>
              <ShareText label="Copy link" text={linkFor(challenge.code)} />
              <Button variant="quiet" disabled={busy} aria-label={`Remove ${challenge.assignment.title || 'untitled challenge'}`} onClick={() => void remove(challenge)}>Remove</Button>
            </div>
          </li>
        ))}
      </ul>}
    </section>
  )
}
