import { useAccount } from '../account/account'
import { Badge } from '../components/Badge'
import { badgeBook } from '../state/badges'
import { useState } from 'react'
import { Outfit } from '../components/Accessories'
import { Toneling } from '../components/Toneling'
import { Button, Segmented, Tape } from '../components/ui'
import {
  BODY_COLORS,
  CHEEK_STYLES,
  EYE_COLORS,
  FLAG_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  NOTE_SHAPES,
  STEM_DIRS,
  isDefaultAvatar,
  resolveAvatar,
  type Avatar,
} from '../state/avatar'
import { updateSave, useSave } from '../state/store'
import { canWear, itemsFor, layerIds, layers, looks, lookIds, pieces, removeLayer, selected, slot, wear, withItem } from '../state/wardrobe'
import type { SaveData } from '../state/save'

const weeklyLink = ['#/community', 'See this week’s challenge']
const destinations = {
  headphones: ['#/', 'Choose a skill'],
  scarf: ['#/community', 'Browse challenges'],
  beret: ['#/path', 'Choose a lesson'],
  cap: ['#/', 'Explore skills'],
  beanie: ['#/rhythm', 'Practice rhythm'],
  crown: ['#/daily', 'Toneling Daily'],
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

export function Wardrobe() {
  const save = useSave()
  return <main className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="text-3xl">Toneling’s wardrobe</Tape>
      <a href="#/" className="underline">Back to practice</a>
    </div>
    <section className="grid grid-cols-[34%_1fr] items-center gap-3 rounded-2xl border border-sequence/40 sm:grid-cols-[9rem_1fr] bg-panel p-4">
      <Toneling mood="happy" className="w-full sm:row-span-2" />
      <div className="grow">
        <p className="text-sm font-semibold text-sequence">{progress(save)}</p>
        <h2 className="font-tape text-2xl text-tape">Your outfit</h2>
        <p className="text-sm text-muted">Mix up to five items. Picking another from the same group swaps just that piece.</p>
      </div>
      <div role="status" className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
        {save.look === 'classic' ? <span>Classic</span> : <>
          {selected(save.look).map(id => <button key={id} className="min-h-11 rounded-xl bg-raised px-2 text-xs sm:text-sm font-bold hover:text-key"
            aria-label={'Take off ' + looks[id].name}
            onClick={() => updateSave(data => removeLayer(data, slot[id]))}>
            {looks[id].name} <span aria-hidden="true" className="ml-1 text-key">&times;</span>
          </button>)}
          <Button variant="quiet" onClick={() => updateSave(data => wear(data, 'classic'))}>Reset to Classic</Button>
        </>}
      </div>
    </section>
    <AvatarCustomizer />
    {layerIds.map(layer => <section key={layer} className="grid gap-3">
      <h2 className="font-tape text-2xl text-tape">{layers[layer]}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {itemsFor(layer).map(id => {
          const item = looks[id]
          const active = pieces(save.look)[layer] === id
          const destination = destinations[id]
          return <article key={id} className={'flex items-center gap-3 rounded-2xl bg-panel p-4 ' + (active ? 'ring-2 ring-key' : '')}>
            <Outfit.Provider value={withItem(save.look, id)}>
              <Toneling mood={active ? 'happy' : 'ready'} className="w-1/3 max-w-24 shrink-0" />
            </Outfit.Provider>
            <div className="min-w-0 grow">
              <h3 className="text-lg font-bold">{item.name}</h3>
              <p className="mb-2 text-sm text-muted">{item.goal}</p>
              {canWear(save, id) ? <Button variant={active ? 'primary' : 'secondary'}
                aria-label={(active ? 'Remove ' : 'Wear ') + item.name}
                onClick={() => updateSave(data => active ? removeLayer(data, layer) : wear(data, id))}>
                {active ? 'Remove' : 'Wear'}
              </Button> : <>
                <p className="text-sm">Locked · {item.count(save)}/{item.target}</p>
                <a href={destination[0]} className="inline-flex min-h-11 items-center underline">{destination[1]}</a>
            </>}
            </div>
          </article>
        })}
      </div>
    </section>)}
  </main>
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
      <span className="text-sm font-semibold text-muted">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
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
                'size-10 rounded-full border-2 transition-transform hover:scale-105 ' +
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

function AvatarCustomizer() {
  const save = useSave()
  const avatar = resolveAvatar(save.avatar)
  const isDefault = isDefaultAvatar(avatar)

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

  return (
    <section className="grid gap-4 rounded-2xl bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-tape text-2xl text-tape">Your Toneling</h2>
          <p className="text-sm text-muted">Free from day one. Pick your note shape, stem direction, colors, cheeks, and hair.</p>
        </div>
        {!isDefault && (
          <Button variant="quiet" onClick={resetAvatar}>
            Reset avatar
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Note shape</span>
          <Segmented
            label="Note shape"
            value={avatar.note}
            options={NOTE_SHAPES.map(value => ({ value, label: NOTE_LABELS[value] }))}
            onChange={note => setAvatar({ note })}
          />
        </div>
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Stem &amp; flag</span>
          <Segmented
            label="Stem and flag direction"
            value={avatar.stem}
            options={STEM_DIRS.map(value => ({ value, label: STEM_LABELS[value] }))}
            onChange={stem => setAvatar({ stem })}
          />
        </div>
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Cheeks</span>
          <Segmented
            label="Cheeks"
            value={avatar.cheeks}
            options={CHEEK_STYLES.map(value => ({ value, label: CHEEK_LABELS[value] }))}
            onChange={cheeks => setAvatar({ cheeks })}
          />
        </div>
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-muted">Hair</span>
          <Segmented
            label="Hair"
            value={avatar.hair}
            options={HAIR_STYLES.map(value => ({ value, label: HAIR_LABELS[value] }))}
            onChange={hair => setAvatar({ hair })}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
    </section>
  )
}
