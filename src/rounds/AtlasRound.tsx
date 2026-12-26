import { useEffect, useMemo, useState } from 'react'
import { engine } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { Guide } from '../components/Toneling'
import { Button } from '../components/ui'
import { Warmth } from '../components/Warmth'
import { WorldMap } from '../components/WorldMap'
import type { MapPin, Shade } from '../components/WorldMap'
import { atlasScore } from '../content/atlas'
import { ATLAS_TRIES, clues, formatKm, judgePin, placeText, warmth } from '../game/atlas'
import type { AtlasPrompt, PinResult } from '../game/atlas'
import { ISO_CODES, countryName, pinFor } from '../game/geo'
import type { LngLat } from '../game/geo'
import { roundTotal } from '../game/scoring'
import type { RoundProps } from './types'

/** Sorted by what players read, but every option's value is the ISO code. */
const OPTIONS = ISO_CODES.map((iso) => ({ iso, name: countryName(iso) })).sort((a, b) => a.name.localeCompare(b.name, 'en'))

function Compass({ degrees }: { degrees: number }) {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true" className="size-9 shrink-0">
      <circle r="11" className="fill-desk stroke-line" />
      <path d="M0 -9L4.500 5L0 2.500L-4.500 5z" transform={`rotate(${degrees})`} className="fill-(--accent)" />
    </svg>
  )
}

export function AtlasRound({ prompt, onScored }: RoundProps<AtlasPrompt>) {
  const { track } = prompt
  const truth = track.originCountryIso
  const { play, stop, playing } = usePlayer<'tune'>()
  const [band, setBand] = useState<'loading' | 'ready' | 'error' | 'synth'>('loading')
  const [heard, setHeard] = useState(false)
  const [draft, setDraft] = useState<{ point: LngLat; iso: string | null } | null>(null)
  const [guesses, setGuesses] = useState<PinResult[]>([])
  const [over, setOver] = useState(false)

  useEffect(() => {
    if (band !== 'loading') return
    let current = true
    engine.loadBand().then(
      () => current && setBand('ready'),
      (error: unknown) => {
        console.error('SoundFont could not load', error)
        if (current) setBand('error')
      },
    )
    return () => void (current = false)
  }, [band])

  const last = guesses.at(-1)
  const allClues = clues(prompt)
  const place = placeText(track)

  const shades = useMemo(() => {
    const map = new Map<string, Shade>()
    for (const g of guesses) if (g.iso) map.set(g.iso, g.borders ? 'neighbor' : 'missed')
    if (over) map.set(truth, 'answer')
    return map
  }, [guesses, over, truth])
  const pins: MapPin[] = guesses.map((g, i) => ({ point: g.point, label: String(i + 1), tone: g.iso === truth ? 'answer' : 'missed' }))
  if (draft) pins.push({ point: draft.point, label: String(guesses.length + 1), tone: 'draft' })
  if (over && last?.iso !== truth) pins.push({ point: [track.lng, track.lat], label: '♪', tone: 'answer' })

  function togglePlay() {
    if (playing) return stop()
    setHeard(true)
    const score = atlasScore(track)
    play('tune', band === 'synth' ? { ...score, band: undefined } : score)
  }

  function finish(all: readonly PinResult[]) {
    setOver(true)
    const points = Math.max(...all.map((g) => g.points))
    onScored({ total: roundTotal([points]), scores: [{ skill: 'origin', points }], tested: [] })
  }

  function dropPin() {
    if (!draft || over) return
    const result = judgePin(draft.point, truth, guesses.length, draft.iso)
    const all = [...guesses, result]
    setGuesses(all)
    setDraft(null)
    engine.chime(result.solved ? 'great' : result.borders ? 'okay' : 'miss')
    if (result.solved || all.length === ATLAS_TRIES) finish(all)
  }

  if (band === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <Guide mood="encouraging" title="The band didn’t show up">
          {window.isSecureContext
            ? 'The instruments could not load. Try again, or let me hum the tune with simple sounds.'
            : 'The instruments need a secure address: https, or localhost. I can still hum the tune with simple sounds.'}
        </Guide>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setBand('synth')}>Use simple sounds</Button>
          <Button onClick={() => setBand('loading')}>Try again</Button>
        </div>
      </div>
    )
  }

  const heat = last && warmth(last.km)
  const chosen = draft?.iso ? countryName(draft.iso) : 'this spot'
  const triedAlready = draft?.iso != null && guesses.some((g) => g.iso === draft.iso)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-end gap-4 md:grid-cols-[1.35fr_1fr]">
        {over ? (
          <Guide mood={last?.solved ? 'happy' : 'encouraging'} title={`${track.title}: ${place}`}>
            <p>
              {last?.iso === truth ? 'You found it! ' : last?.solved ? 'Right at the border, that counts! ' : ''}
              {track.story}
            </p>
          </Guide>
        ) : last && heat ? (
          <Guide mood="encouraging" title={last.borders ? 'Borders!' : `Not ${last.iso ? countryName(last.iso) : 'out there'}`}>
            <div className="flex items-center gap-3">
              <Compass degrees={last.degrees} />
              <p>
                {last.borders && last.iso ? `The tune lives right next to ${countryName(last.iso)}. ` : ''}
                Go {last.wind}, about {formatKm(last.km)} to its border.
              </p>
            </div>
            <p className="mt-2"><Warmth steps={heat.steps} label={heat.label} /></p>
          </Guide>
        ) : (
          <Guide mood={playing ? 'listening' : heard ? 'thinking' : 'ready'} title="Where is this tune from?">
            {heard
              ? 'Tap the map to place a pin. Anywhere inside the right country gets full marks.'
              : 'Listen to the melody and its instruments, then place a pin on the map.'}
          </Guide>
        )}
        <div className="flex flex-col gap-3">
          <ol aria-label="Clues" className="flex flex-col gap-1.5 rounded-2xl bg-panel px-4 py-3 text-sm">
            {allClues.map(({ name, text }, i) => (
              <li key={name} className="text-pretty">
                <span className="font-semibold">{name}: </span>
                {over || i < guesses.length ? (
                  <span className="text-cream/90">{text}</span>
                ) : (
                  <span className="text-muted">opens after {i === 0 ? 'your first pin' : `pin ${i + 1}`}</span>
                )}
              </li>
            ))}
          </ol>
          <Button variant={heard ? 'secondary' : 'primary'} disabled={band === 'loading'} onClick={togglePlay}>
            {band === 'loading' ? 'The band is setting up…' : playing ? 'Stop' : heard ? 'Play again' : 'Play the tune'}
          </Button>
        </div>
      </div>

      <WorldMap
        pins={pins}
        shades={shades}
        frame={over ? [...guesses.map((g) => g.point), [track.lng, track.lat]] : undefined}
        onPick={over ? undefined : (point, iso) => setDraft({ point, iso })}
      />

      {over ? (
        <p className="text-sm text-pretty text-muted">
          {track.composerOrTradition}. {track.attribution}{' '}
          <a className="text-cream underline underline-offset-4" href="#/credits">All credits</a>
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-0 grow items-center gap-2 text-sm text-muted sm:grow-0">
            <span className="shrink-0">Or pick from a list</span>
            <select
              value={draft?.iso ?? ''}
              onChange={(e) => e.target.value && setDraft({ point: pinFor(e.target.value), iso: e.target.value })}
              className="min-h-11 w-full min-w-0 rounded-lg bg-raised px-3 text-base text-cream ring-1 ring-line ring-inset sm:w-56"
            >
              <option value="">Choose a country</option>
              {OPTIONS.map(({ iso, name }) => <option key={iso} value={iso}>{name}</option>)}
            </select>
          </label>
          <div className="flex grow flex-wrap justify-end gap-3">
            {guesses.length > 0 && <Button variant="quiet" onClick={() => finish(guesses)}>Show me the answer</Button>}
            <Button
              variant="primary"
              className="grow sm:min-w-64 sm:grow-0"
              disabled={!heard || !draft || triedAlready}
              onClick={dropPin}
            >
              {!heard ? 'Play the tune first' : !draft ? 'Place your pin' : triedAlready ? 'Try another country' : `Guess ${chosen}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
