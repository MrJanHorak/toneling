import { useEffect, useState } from 'react'
import { fetchPortrait, sharePortrait } from '../account/portraits'
import { PlayerPortrait, PortraitCaption } from '../components/PlayerPortrait'
import { Button } from '../components/ui'
import type { Portrait } from '../state/profile'

// Mount with key={handle} so a creator change never shows the last person's portrait.
export function SharedPortrait({ handle, preview }: { handle: string; preview?: Portrait }) {
  const [live, setLive] = useState<Portrait | null>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true
    void fetchPortrait(handle).then(data => { if (active) setLive(data) })
      .catch(() => { if (active) setError('Could not check your public portrait.') })
    return () => { active = false }
  }, [handle, retry])

  async function change(next: Portrait | null) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await sharePortrait(handle, next)
      setLive(next)
      setMessage(next ? 'Portrait published.' : 'Portrait removed from your creator page.')
    } catch {
      setError('Could not change visibility. Check your connection and try again.')
    } finally { setBusy(false) }
  }

  if (!preview) return live && <div className="flex items-center gap-5 rounded-2xl bg-panel p-5">
    <PlayerPortrait value={live} />
    <PortraitCaption value={live} />
  </div>

  const current = live && JSON.stringify(live) === JSON.stringify(preview)
  return <div className="grid gap-3 rounded-xl bg-panel p-3">
    <h4 className="font-bold">Public portrait</h4>
    {live === undefined ? !error ? <p>Checking visibility...</p>
      : <Button onClick={() => { setError(''); setRetry(n => n + 1) }}>Retry</Button>
      : <>
        {live && <div className="flex items-center gap-4">
          <PlayerPortrait value={live} />
          <div><p className="font-semibold text-sequence">Currently public</p><PortraitCaption value={live} /></div>
        </div>}
        <p>{live ? 'Your edits stay private until you update this portrait.' : 'Your look is private. Publish to show your color, accessory, frame, title and badge to anyone visiting your creator page.'}</p>
        <div className="flex flex-wrap gap-2">
          {!current && <Button disabled={busy} variant="primary" onClick={() => void change(preview)}>
            {live ? 'Update public portrait' : 'Publish portrait'}
          </Button>}
          {live && <Button disabled={busy} onClick={() => void change(null)}>Hide portrait</Button>}
        </div>
      </>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert" className="text-off">{error}</p>}
  </div>
}
