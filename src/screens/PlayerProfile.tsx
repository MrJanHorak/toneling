import { useEffect, useState } from 'react'
import { creatorName, reserveUsername, validHandle } from '../account/community'
import { Toneling } from '../components/Toneling'
import { Button, field } from '../components/ui'
import { portraitColors, type PortraitColor } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { canWear, lookIds, looks, wear } from '../state/wardrobe'

const swatches: Record<PortraitColor, string> = {
  gold: 'bg-key', coral: 'bg-rhythm', mint: 'bg-sequence', sky: 'bg-tuner', lilac: 'bg-odd',
}

export function PlayerProfile({ uid }: { uid: string }) {
  const save = useSave()
  const [name, setName] = useState<string | null>()
  const [draft, setDraft] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void creatorName(uid).then(value => { if (active) setName(value) })
      .catch(() => { if (active) setName(null) })
    return () => { active = false }
  }, [uid, attempt])

  async function reserve() {
    if (!confirm || busy || name !== '' || !validHandle(draft)) return
    setBusy(true)
    setError('')
    try {
      await reserveUsername(uid, draft)
      setName(draft)
    } catch {
      setError('Could not reserve that username. It may be taken. Check your connection or try another name.')
      setConfirm(false)
      setName(undefined)
      setAttempt(n => n + 1)
    } finally { setBusy(false) }
  }

  return <section aria-label="Your profile" className="grid gap-4 rounded-2xl border border-line bg-desk p-4">
    <div className="flex items-center gap-2 sm:gap-4">
      <div className={'relative isolate grid size-20 shrink-0 min-[380px]:size-24 sm:size-28 place-items-center rounded-full ' + swatches[save.portrait]}>
        <div className="absolute inset-1 -z-10 rounded-full border border-white/30 bg-desk/65" />
        <span aria-hidden="true" className="absolute top-4 left-4 text-tape">&#10022;</span>
        <Toneling mood="happy" className="w-3/4" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-tape text-2xl sm:text-3xl text-tape wrap-anywhere">{name ? '@' + name : 'My Toneling'}</h2>
        <p className="text-sm text-muted">Your portrait is private.</p>
        <div className="flex flex-wrap" role="group" aria-label="Portrait color">
          {portraitColors.map(color => <button key={color} type="button" aria-label={color} title={color}
            aria-pressed={save.portrait === color} className="grid min-h-11 w-1/5 max-w-11 place-items-center rounded-full"
            onClick={() => updateSave(current => ({ ...current, portrait: color }))}>
            <span className={'grid size-6 min-[380px]:size-7 place-items-center rounded-full font-bold text-ink ' + swatches[color]}>
              {save.portrait === color && <span aria-hidden="true">&#10003;</span>}
            </span>
          </button>)}
        </div>
      </div>
    </div>
    <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
      <label className="grid min-w-0 grow basis-full gap-1 text-sm text-muted sm:basis-auto">Accessory
        <select className={field} value={save.look} onChange={event => {
          const look = event.target.value
          updateSave(current => canWear(current, look) ? wear(current, look) : current)
        }}>
          {lookIds.filter(id => canWear(save, id)).map(id => <option key={id} value={id}>{looks[id].name}</option>)}
        </select>
      </label>
      <a className="inline-flex min-h-11 items-center font-semibold text-key underline" href="#/wardrobe">Open wardrobe</a>
      <a className="inline-flex min-h-11 items-center underline" href="#/badges">My badges</a>
    </div>
    <div className="grid gap-2 border-t border-line pt-3 text-sm">
      <h3 className="font-tape text-xl text-sequence">Community username</h3>
      {name === undefined ? <p role="status">Checking your username...</p>
        : name === null ? <Button onClick={() => { setName(undefined); setAttempt(n => n + 1) }}>Retry loading username</Button>
        : name ? <>
          <p>Your username appears on each new Community listing. Your email stays private.</p>
          <a href={'#/creator/' + name} className="inline-flex min-h-11 items-center font-semibold underline">View public creator page</a>
        </> : <>
          <p>Only needed to publish. Choose a nickname without personal details. It will appear on every new Community listing.</p>
          <label className="grid gap-1">Username
            <input className={field + ' w-full min-w-0'} autoComplete="off" autoCapitalize="none" spellCheck={false}
              maxLength={20} placeholder="e.g. beat_fox" value={draft} disabled={busy || confirm}
              aria-describedby="username-help" onChange={e => { setDraft(e.target.value.toLowerCase()); setError('') }} />
          </label>
          <p id="username-help" className="text-muted">Start with a letter. Use 3 to 20 lowercase letters, digits or underscores.</p>
          {confirm ? <>
            <p className="wrap-anywhere">Reserve <strong>@{draft}</strong> permanently? You cannot change it later.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" disabled={busy} onClick={() => void reserve()}>Confirm username</Button>
              <Button disabled={busy} onClick={() => setConfirm(false)}>Edit</Button>
            </div>
          </> : <Button disabled={!validHandle(draft)} onClick={() => setConfirm(true)}>Choose username</Button>}
          {error && <p role="alert" className="text-off">{error}</p>}
        </>}
    </div>
  </section>
}
