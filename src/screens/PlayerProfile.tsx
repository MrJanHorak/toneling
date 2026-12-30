import { useEffect, useState } from 'react'
import { creatorName, reserveUsername, validHandle } from '../account/community'
import { PlayerPortrait, PortraitCaption, swatches } from '../components/PlayerPortrait'
import { AccessoryIcon } from '../components/Accessories'
import { Badge } from '../components/Badge'
import { ModeIcon } from '../components/ChallengeArt'
import { PictureSelect } from '../components/PictureSelect'
import { SharedPortrait } from './SharedPortrait'
import { Button, field } from '../components/ui'
import { earnedStyle, frames, portraitColors, portraitOf, profileBadges, titles, type Style } from '../state/profile'
import { updateSave, useSave } from '../state/store'
import { canWear, itemsFor, layers, layerIds, looks, pieces, removeLayer, wear } from '../state/wardrobe'

export function PlayerProfile({ uid }: { uid: string }) {
  const save = useSave()
  const preview = portraitOf(save)
  const badges = profileBadges(save)
  function style(key: keyof Style, value: string | number) {
    updateSave(current => ({ ...current, style: earnedStyle(current, { ...current.style, [key]: value }) }))
  }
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
      <PlayerPortrait value={preview} />
      <div className="min-w-0 flex-1">
        <h2 className="font-tape text-2xl sm:text-3xl text-tape wrap-anywhere">{name ? '@' + name : 'My Toneling'}</h2>
        <PortraitCaption value={preview} />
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
    <div className="grid gap-3 sm:grid-cols-2">
      {layerIds.map(layer => {
        const available = itemsFor(layer).filter(id => canWear(save, id))
        if (!available.length) return null
        return <PictureSelect key={layer} label={layers[layer]} value={pieces(save.look)[layer] ?? ''}
          options={[{ value: '', label: 'None' }, ...available.map(item => ({
            value: item, label: looks[item].name, art: <AccessoryIcon item={item} />,
          }))]}
          onChange={value => {
            const item = available.find(id => id === value)
            updateSave(current => item ? wear(current, item) : removeLayer(current, layer))
          }} />
      })}
      <PictureSelect label="Portrait frame" value={preview.frame} onChange={value => style('frame', value)}
        options={(Object.keys(frames) as Style['frame'][]).map(frame => ({
          value: frame, label: frames[frame].label, locked: !frames[frame].earned(save),
          art: <PlayerPortrait small value={{ ...preview, frame, badge: -1 }} />,
        }))} />
      <PictureSelect label="Creator title" value={preview.title} onChange={value => style('title', value)}
        options={(Object.keys(titles) as Style['title'][]).map(title => ({
          value: title, label: titles[title].label, locked: !titles[title].earned(save),
          art: title === 'none' ? undefined : <ModeIcon kind={title === 'melody' ? 'sequence' : title} />,
        }))} />
      <PictureSelect label="Featured badge" value={String(preview.badge)} onChange={value => style('badge', Number(value))}
        options={[{ value: '-1', label: 'No badge' }, ...badges.flatMap((badge, i) => badge.earned ? [{
          value: String(i), label: badge.title, art: <Badge index={i} className="size-full" />,
        }] : [])]} />
    </div>
    <details className="rounded-xl bg-panel px-3 text-sm">
      <summary className="cursor-pointer py-3 font-semibold text-tape">How to unlock more styles</summary>
      <ul className="grid gap-2 pb-3">
        {[...Object.values(frames), ...Object.values(titles)].filter(item => item.goal).map(item =>
          <li key={item.label}><strong className="text-key">{item.label}</strong> &middot; {item.earned(save) ? 'Unlocked' : item.goal}</li>)}
        <li>Finish weekly challenges in different seasons to earn accessories. Feature any earned weekly pin or achievement medal.</li>
      </ul>
    </details>
    <div className="flex flex-wrap gap-x-4">
      <a className="inline-flex min-h-11 items-center font-semibold text-key underline" href="#/wardrobe">Open wardrobe</a>
      <a className="inline-flex min-h-11 items-center underline" href="#/badges">My badges</a>
    </div>
    <div className="grid gap-2 border-t border-line pt-3 text-sm">
      <h3 className="font-tape text-xl text-sequence">Community username</h3>
      {name === undefined ? <p role="status">Checking your username...</p>
        : name === null ? <Button onClick={() => { setName(undefined); setAttempt(n => n + 1) }}>Retry loading username</Button>
        : name ? <>
          <p>Your username appears on each new Community listing. Your email stays private.</p>
          <SharedPortrait key={name} handle={name} preview={preview} />
          <a href={'#/creator/' + name} className="inline-flex min-h-11 items-center font-semibold underline">View public creator page</a>
        </> : <>
          <p>Choose a username to publish challenges or a portrait. Choose a nickname without personal details. It will appear on every new Community listing.</p>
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
