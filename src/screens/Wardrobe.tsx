import { useState } from 'react'
import { Outfit } from '../components/Accessories'
import { Toneling } from '../components/Toneling'
import { Button, Tape } from '../components/ui'
import { updateSave, useSave } from '../state/store'
import { canWear, looks, lookIds, wear } from '../state/wardrobe'
import type { SaveData } from '../state/save'

const destinations = {
  headphones: ['#/', 'Choose a skill'],
  scarf: ['#/community', 'Browse challenges'],
  beret: ['#/path', 'Choose a lesson'],
  cap: ['#/', 'Explore skills'],
  beanie: ['#/rhythm', 'Practice rhythm'],
  crown: ['#/daily', 'Daily Practice'],
}

function progress(save: SaveData) {
  return (lookIds.filter(id => canWear(save, id)).length - 1) + ' of ' + (lookIds.length - 1) + ' accessories unlocked'
}

// Compare with the start of this visit, so old unlocks never trigger a celebration on load.
export function UnlockNotice() {
  const save = useSave()
  const [initial] = useState(() => lookIds.filter(id => canWear(save, id)))
  const earned = lookIds.filter(id => !initial.includes(id) && canWear(save, id))
  const [dismissed, setDismissed] = useState<typeof earned>([])
  const fresh = earned.filter(id => !dismissed.includes(id))
  const latest = fresh.at(-1)
  if (!latest) return null
  return <aside className="flex flex-wrap items-center gap-3 rounded-2xl border border-key bg-panel px-4 py-2">
    <Outfit.Provider value={latest}>
      <Toneling mood="happy" className="w-16" />
    </Outfit.Provider>
    <div className="mr-auto">
      <p role="status" className="font-bold text-key">Unlocked · {fresh.map(id => looks[id].name).join(', ')}</p>
      <a className="inline-flex min-h-11 items-center underline" href="#/wardrobe">Dress Toneling</a>
    </div>
    <Button variant="quiet" onClick={() => setDismissed(earned)}>Dismiss</Button>
  </aside>
}

export function WardrobeLink() {
  const save = useSave()
  return <a href="#/wardrobe" className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-sm">
    <span className="font-bold text-key underline">Dress Toneling</span>
    <span className="text-muted">{progress(save)}</span>
  </a>
}

export function Wardrobe() {
  const save = useSave()
  return <main className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="text-3xl">Toneling’s wardrobe</Tape>
      <a href="#/" className="underline">Back to practice</a>
    </div>
    <section className="flex items-center gap-4 rounded-2xl bg-panel p-4">
      <Toneling mood="happy" className="w-1/4 max-w-28 shrink-0" />
      <div>
        <p role="status" className="text-xl font-bold">{looks[save.look].name} · {progress(save)}</p>
        <p className="mt-1 text-sm text-muted">Pick one look at a time. It stays with your progress. Your scores and shared links stay the same.</p>
      </div>
    </section>
    <div className="grid gap-4 sm:grid-cols-2">
      {lookIds.map(id => {
        const item = looks[id]
        const active = save.look === id
        const unlocked = canWear(save, id)
        const destination = id !== 'classic' && destinations[id]
        return <section key={id} className={'flex items-center gap-3 rounded-2xl bg-panel p-4 ' + (active ? 'ring-2 ring-key' : '')}>
          <Outfit.Provider value={id}>
            <Toneling mood={active ? 'happy' : 'ready'} className="w-1/3 max-w-24 shrink-0" />
          </Outfit.Provider>
          <div className="min-w-0 grow">
            <h2 className="text-lg font-bold">{item.name}</h2>
            <p className="mb-2 text-sm text-muted">{item.goal}</p>
            {unlocked ? <Button variant={active ? 'primary' : 'secondary'} aria-pressed={active}
              aria-label={'Wear ' + item.name} disabled={active} onClick={() => updateSave(data => wear(data, id))}>
              {active ? 'Wearing' : 'Wear'}
            </Button> : destination && <>
              <p className="text-sm">Locked · {item.count(save)}/{item.target}</p>
              <a href={destination[0]} className="inline-flex min-h-11 items-center underline">{destination[1]}</a>
            </>}
          </div>
        </section>
      })}
    </div>
  </main>
}
