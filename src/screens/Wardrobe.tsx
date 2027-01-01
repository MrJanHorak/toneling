import { useState } from 'react'
import { useAccount } from '../account/account'
import { AccessoryIcon, Outfit } from '../components/Accessories'
import { Badge } from '../components/Badge'
import { PictureSelect } from '../components/PictureSelect'
import { Toneling } from '../components/Toneling'
import { Button, Tape, Toggle } from '../components/ui'
import {
  BODY_COLORS,
  CHEEK_STYLES,
  EYE_COLORS,
  FACE_DETAILS,
  FLAG_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  MOUTH_STYLES,
  NOTE_SHAPES,
  STEM_DIRS,
  isDefaultAvatar,
  resolveAvatar,
  type Avatar,
} from '../state/avatar'
import { badgeBook } from '../state/badges'
import type { SaveData } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { canWear, itemsFor, layerIds, layers, looks, lookIds, pieces, removeLayer, selected, slot, wear } from '../state/wardrobe'

const weeklyLink = ['#/community', 'See this week’s challenge']
const destinations = {
  headphones: ['#/', 'Choose a skill'],
  earbuds: ['#/', 'Play a round'],
  hoops: ['#/key', 'Key Wheel'],
  earcuff: ['#/', 'Explore skills'],
  scarf: ['#/community', 'Browse challenges'],
  ribbon: ['#/', 'Play a round'],
  choker: ['#/key', 'Key Wheel'],
  ascot: ['#/path', 'Learning path'],
  pearls: ['#/daily', 'Toneling Daily'],
  beret: ['#/path', 'Choose a lesson'],
  cap: ['#/', 'Explore skills'],
  beanie: ['#/rhythm', 'Practice rhythm'],
  bucket: ['#/sequence', 'Sequence & Contour'],
  crown: ['#/daily', 'Toneling Daily'],
  laurel: ['#/daily', 'Toneling Daily'],
  glasses: ['#/', 'Play a round'],
  hearts: ['#/', 'Explore skills'],
  studio: ['#/origin', 'Tune Atlas'],
  stars: ['#/oddity', 'Odd One Out'],
  monocle: ['#/daily', 'Toneling Daily'],
  treble: ['#/path', 'Learning path'],
  sharp: ['#/tuning', 'Pitch Drift'],
  vinyl: ['#/meter', 'Meter'],
  sticker: ['#/', 'Play a round'],
  explorer: ['#/origin', 'Tune Atlas'],
  baton: ['#/path', 'Learning path'],
  frost: weeklyLink, bloom: weeklyLink, sun: weeklyLink, leaf: weeklyLink,
}

function progress(save: SaveData) {
  return (lookIds.filter(id => canWear(save, id)).length - 1) + ' of ' + (lookIds.length - 1) + ' accessories unlocked'
}

// Compare with the start of this visit, so old unlocks never trigger a celebration on load.
export function UnlockNotice() {
  const signedIn = !!useAccount().user
  const save = useSave()
  const { achievements, weeklyPins } = badgeBook(save)
  const earned = [
    ...lookIds.filter(id => canWear(save, id)).map(id => ({ name: looks[id].name, art:
      <Outfit.Provider value={id}><Toneling mood="happy" className="w-16" /></Outfit.Provider>, badge: false })),
    ...achievements.flatMap(({ title, value, target }, index) => value >= target ? [{
      name: title, art: <Badge index={weeklyPins.length + index} className="w-16" />, badge: true,
    }] : []),
  ]
  const [seen, setSeen] = useState(() => earned.map(item => item.name))
  const fresh = earned.filter(item => !seen.includes(item.name))
  const latest = fresh.at(-1)
  if (!latest) return null
  return <aside className="flex flex-wrap items-center gap-3 rounded-2xl border border-key bg-panel px-4 py-2">
    {latest.art}
    <div className="mr-auto">
      <p role="status" className="font-bold text-key">Unlocked · {fresh.map(item => item.name).join(', ')}</p>
      <div className="flex flex-wrap gap-x-4">
        {signedIn && fresh.some(item => item.badge) && <a className="inline-flex min-h-11 items-center underline" href="#/badges">My badges</a>}
        {fresh.some(item => !item.badge) && <a className="inline-flex min-h-11 items-center underline" href="#/wardrobe">Dress Toneling</a>}
      </div>
    </div>
    <Button variant="quiet" onClick={() => setSeen(earned.map(item => item.name))}>Dismiss</Button>
  </aside>
}

export function WardrobeLink() {
  const signedIn = !!useAccount().user
  const save = useSave()
  return <div className="flex flex-wrap items-center gap-x-4 text-sm">
    <a href="#/wardrobe" className="inline-flex min-h-11 flex-wrap items-center gap-x-2">
      <span className="font-bold text-key underline">Dress Toneling</span>
      <span className="text-muted">{progress(save)}</span>
    </a>
    {signedIn && <a className="inline-flex min-h-11 items-center underline" href="#/badges">My badges</a>}
  </div>
}

const NOTE_LABELS: Record<Avatar['note'], string> = {
  eighth: 'Eighth',
  quarter: 'Quarter',
  sixteenth: 'Sixteenth',
  half: 'Half',
}

const STEM_LABELS: Record<Avatar['stem'], string> = {
  up: 'Up',
  down: 'Down',
}

const CHEEK_LABELS: Record<Avatar['cheeks'], string> = {
  none: 'None',
  freckles: 'Freckles',
  blush: 'Blush',
}

const HAIR_LABELS: Record<Avatar['hair'], string> = {
  none: 'None',
  curl: 'Curl',
  spiky: 'Spiky',
  swoop: 'Swoop',
  bob: 'Bob',
  ponytail: 'Ponytail',
  buns: 'Buns',
  waves: 'Waves',
  braids: 'Braids',
  afro: 'Afro',
  highbun: 'High bun',
  sidepony: 'Side ponytail',
}

const DETAIL_LABELS: Record<Avatar['detail'], string> = {
  none: 'None',
  lashes: 'Lashes',
  dimples: 'Dimples',
  mole: 'Beauty mark',
  bandaid: 'Band-aid',
}

const MOUTH_LABELS: Record<Avatar['mouth'], string> = {
  classic: 'Classic smile',
  grin: 'Big grin',
  smirk: 'Shy smirk',
  cat: 'Cat smile',
}

function ColorSwatches({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly { hex: string; name: string }[]
  onChange: (hex: string) => void
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-sm text-muted">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map(option => {
          const active = option.hex === value
          return (
            <button
              key={option.hex}
              type="button"
              aria-label={label + ': ' + option.name}
              aria-pressed={active}
              title={option.name}
              onClick={() => onChange(option.hex)}
              className={
                'size-8 rounded-full border-2 transition-transform hover:scale-105 ' +
                (active ? 'border-cream ring-2 ring-key' : 'border-line')
              }
              style={{ backgroundColor: option.hex }}
            />
          )
        })}
      </div>
    </div>
  )
}

export function Wardrobe() {
  const save = useSave()
  const avatar = resolveAvatar(save.avatar)
  const isDefault = isDefaultAvatar(avatar)
  const worn = pieces(save.look)
  const lockedItems = lookIds.filter(id => id !== 'classic' && !canWear(save, id)) as Exclude<keyof typeof looks, 'classic'>[]

  function setAvatar(patch: Partial<Avatar>) {
    updateSave(data => {
      const next = resolveAvatar({ ...resolveAvatar(data.avatar), ...patch })
      if (isDefaultAvatar(next)) {
        const rest = { ...data }
        delete rest.avatar
        return rest
      }
      return { ...data, avatar: next }
    })
  }

  function resetAvatar() {
    updateSave(data => {
      const rest = { ...data }
      delete rest.avatar
      return rest
    })
  }

  return <main className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="text-3xl">Toneling’s wardrobe</Tape>
      <a href="#/" className="underline">Back to practice</a>
    </div>

    <section className="grid gap-5 rounded-2xl border border-sequence/40 bg-panel p-4">
      <div className="grid grid-cols-[34%_1fr] items-center gap-3 sm:grid-cols-[8.5rem_1fr]">
        <Toneling mood="happy" className="w-full sm:row-span-2" />
        <div className="grow">
          <p className="text-sm font-semibold text-sequence">{progress(save)}</p>
          <h2 className="font-tape text-2xl text-tape">Your Toneling</h2>
          <p className="text-sm text-muted">Customize your look freely, and mix up to five unlockable accessories.</p>
        </div>
        <div role="status" className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
          {save.look === 'classic' ? <span className="text-sm text-muted">Classic outfit</span> : <>
            {selected(save.look).map(id => <button key={id} className="min-h-10 rounded-xl bg-raised px-2.5 text-xs font-bold hover:text-key sm:text-sm"
              aria-label={'Take off ' + looks[id].name}
              onClick={() => updateSave(data => removeLayer(data, slot[id]))}>
              {looks[id].name} <span aria-hidden="true" className="ml-1 text-key">&times;</span>
            </button>)}
            <Button variant="quiet" onClick={() => updateSave(data => wear(data, 'classic'))}>Reset outfit</Button>
          </>}
          {!isDefault && (
            <Button variant="quiet" onClick={resetAvatar}>Reset avatar</Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-tape text-xl text-tape">Appearance</h3>
          <Toggle
            label="Dotted note"
            checked={avatar.dotted}
            onChange={dotted => setAvatar({ dotted })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <PictureSelect
            label="Note shape"
            value={avatar.note}
            options={NOTE_SHAPES.map(note => ({
              value: note,
              label: NOTE_LABELS[note],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, note }} /></Outfit.Provider>,
            }))}
            onChange={note => setAvatar({ note: note as Avatar['note'] })}
          />
          <PictureSelect
            label="Stem & flag"
            value={avatar.stem}
            options={STEM_DIRS.map(stem => ({
              value: stem,
              label: STEM_LABELS[stem],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, stem }} /></Outfit.Provider>,
            }))}
            onChange={stem => setAvatar({ stem: stem as Avatar['stem'] })}
          />
          <PictureSelect
            label="Hair"
            value={avatar.hair}
            options={HAIR_STYLES.map(hair => ({
              value: hair,
              label: HAIR_LABELS[hair],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, hair }} /></Outfit.Provider>,
            }))}
            onChange={hair => setAvatar({ hair: hair as Avatar['hair'] })}
          />
          <PictureSelect
            label="Cheeks"
            value={avatar.cheeks}
            options={CHEEK_STYLES.map(cheeks => ({
              value: cheeks,
              label: CHEEK_LABELS[cheeks],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, cheeks }} /></Outfit.Provider>,
            }))}
            onChange={cheeks => setAvatar({ cheeks: cheeks as Avatar['cheeks'] })}
          />
          <PictureSelect
            label="Face detail"
            value={avatar.detail}
            options={FACE_DETAILS.map(detail => ({
              value: detail,
              label: DETAIL_LABELS[detail],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, detail }} /></Outfit.Provider>,
            }))}
            onChange={detail => setAvatar({ detail: detail as Avatar['detail'] })}
          />
          <PictureSelect
            label="Smile"
            value={avatar.mouth}
            options={MOUTH_STYLES.map(mouth => ({
              value: mouth,
              label: MOUTH_LABELS[mouth],
              art: <Outfit.Provider value="classic"><Toneling mood="ready" avatar={{ ...avatar, mouth }} /></Outfit.Provider>,
            }))}
            onChange={mouth => setAvatar({ mouth: mouth as Avatar['mouth'] })}
          />
        </div>

        <div className="grid gap-4 pt-1 sm:grid-cols-2">
          <ColorSwatches
            label="Body color"
            value={avatar.body}
            options={BODY_COLORS}
            onChange={body => setAvatar({ body })}
          />
          <ColorSwatches
            label="Flag color"
            value={avatar.flag}
            options={FLAG_COLORS}
            onChange={flag => setAvatar({ flag })}
          />
          <ColorSwatches
            label="Hair color"
            value={avatar.hairColor}
            options={HAIR_COLORS}
            onChange={hairColor => setAvatar({ hairColor })}
          />
          <ColorSwatches
            label="Eye color"
            value={avatar.eyeColor}
            options={EYE_COLORS}
            onChange={eyeColor => setAvatar({ eyeColor })}
          />
        </div>
      </div>

      <div className="grid gap-3 border-t border-line pt-4">
        <h3 className="font-tape text-xl text-tape">Accessories</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {layerIds.map(layer => {
            const items = itemsFor(layer)
            return (
              <PictureSelect
                key={layer}
                label={layers[layer]}
                value={worn[layer] ?? ''}
                options={[
                  { value: '', label: 'None' },
                  ...items.map(id => {
                    const item = looks[id]
                    const unlocked = canWear(save, id)
                    return {
                      value: id,
                      label: item.name,
                      locked: !unlocked,
                      hint: unlocked ? undefined : `${item.count(save)}/${item.target}`,
                      art: <AccessoryIcon item={id} />,
                    }
                  }),
                ]}
                onChange={value => {
                  const item = items.find(id => id === value)
                  updateSave(data => item ? wear(data, item) : removeLayer(data, layer))
                }}
              />
            )
          })}
        </div>
      </div>

      {lockedItems.length > 0 && (
        <details className="rounded-xl bg-desk px-3 text-sm">
          <summary className="cursor-pointer py-3 font-semibold text-tape">
            How to unlock more accessories ({lockedItems.length} locked)
          </summary>
          <ul className="grid gap-2 pb-3 sm:grid-cols-2">
            {lockedItems.map(id => {
              const item = looks[id]
              const destination = destinations[id]
              return (
                <li key={id} className="flex items-start gap-2.5 rounded-lg bg-panel p-2.5">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center opacity-50 grayscale [&>svg]:size-full">
                    <AccessoryIcon item={id} />
                  </span>
                  <div className="min-w-0 grow">
                    <p className="font-semibold text-cream">{item.name}</p>
                    <p className="text-xs text-muted">{item.goal} · Locked · {item.count(save)}/{item.target}</p>
                    <a href={destination[0]} className="inline-flex min-h-8 items-center text-xs font-semibold text-key underline">
                      {destination[1]}
                    </a>
                  </div>
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </section>
  </main>
}
