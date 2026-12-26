import { useEffect, useState } from 'react'
import { engine } from '../audio/engine'
import { tonicChordNotes } from '../audio/scores'
import { usePlayer } from '../audio/usePlayer'
import { CircleOfFifths } from '../components/CircleOfFifths'
import { StemMixer } from '../components/StemMixer'
import { TapPad } from '../components/TapPad'
import { TempoDial } from '../components/TempoDial'
import { Guide } from '../components/Toneling'
import { Button, Segmented } from '../components/ui'
import { Warmth } from '../components/Warmth'
import { STEMS } from '../content/band'
import { trackScore } from '../content/catalog'
import { keyHint, signatureText, tempoFeedback } from '../game/feedback'
import { attemptPoints, roundTotal, scoreBpm, scoreKey } from '../game/scoring'
import type { SkillScore } from '../game/scoring'
import { keyName, sameKey } from '../game/theory'
import type { MusicalKey } from '../game/theory'
import {
  METER_FACT, PULSE_TRIES, addTap, meterHint, meterPoints, stemPenalty, tapTempo,
} from '../game/unmask'
import type { PulseFeel, UnmaskPrompt } from '../game/unmask'
import type { StemId } from '../types/track'
import type { RoundProps } from './types'

const FEELS: { value: PulseFeel; label: string }[] = [
  { value: 'simple', label: 'Twos and fours' },
  { value: 'triple', label: 'Threes (waltz)' },
  { value: 'compound', label: 'Rolling (6/8)' },
]
const STEM_NAMES: Record<StemId, string> = { drums: 'drums', bass: 'bass', harmony: 'harmony', melody: 'melody' }

interface Pulse {
  meter: number
  tempo: SkillScore
  bpm: number
  solved: boolean
}

export function UnmaskRound({ prompt, onScored }: RoundProps<UnmaskPrompt>) {
  const { track, key: truth, bpm, transpose, feel: trueFeel } = prompt
  const { play, stop, playing } = usePlayer<'track'>()
  const [band, setBand] = useState<'loading' | 'ready' | 'error'>('loading')
  const [heard, setHeard] = useState(false)
  const [revealed, setRevealed] = useState(1)
  const [off, setOff] = useState<ReadonlySet<StemId>>(new Set())

  const [feel, setFeel] = useState<PulseFeel | null>(null)
  const [bpmGuess, setBpmGuess] = useState(100)
  const [taps, setTaps] = useState<number[]>([])
  const [missedFeels, setMissedFeels] = useState<PulseFeel[]>([])
  const [pulse, setPulse] = useState<Pulse | null>(null)

  const [selected, setSelected] = useState<MusicalKey | null>(null)
  const [guesses, setGuesses] = useState<{ key: MusicalKey; points: number }[]>([])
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

  const next = STEMS[revealed]
  const lastGuess = guesses.at(-1)
  const solved = lastGuess !== undefined && sameKey(lastGuess.key, truth)
  const hint = lastGuess ? keyHint(lastGuess.key, truth) : null
  const tried = selected !== null && guesses.some((g) => sameKey(g.key, selected))

  function reveal(count: number) {
    // Only gains move here, so the loop keeps its place while a stem joins.
    STEMS.slice(revealed, count).forEach((stem) => engine.setStemMuted(stem, false))
    setRevealed(Math.max(revealed, count))
  }

  function togglePlay() {
    if (playing) return stop()
    setHeard(true)
    setTaps([])
    const muted = STEMS.filter((stem, i) => i >= revealed || off.has(stem))
    play('track', trackScore(track, bpm, transpose), { muted })
  }

  function toggleStem(stem: StemId, on: boolean) {
    engine.setStemMuted(stem, !on)
    setOff((old) => {
      const changed = new Set(old)
      if (on) changed.delete(stem)
      else changed.add(stem)
      return changed
    })
  }

  function tap(time: number) {
    const run = addTap(taps, time)
    setTaps(run)
    const measured = tapTempo(run)
    if (measured) setBpmGuess(measured)
  }

  function lockPulse() {
    if (!feel || pulse) return
    const attempt = missedFeels.length
    const right = feel === trueFeel
    reveal(2)
    if (!right && attempt + 1 < PULSE_TRIES) {
      engine.chime('miss')
      setMissedFeels([...missedFeels, feel])
      setFeel(null)
      return
    }
    const scored = scoreBpm(bpmGuess, bpm)
    engine.chime(right ? (scored.points >= 750 ? 'great' : 'okay') : 'miss')
    setPulse({
      meter: meterPoints(feel, trueFeel, attempt),
      tempo: { ...scored, points: attemptPoints(scored.points, attempt) },
      bpm: bpmGuess,
      solved: right,
    })
  }

  function selectKey(key: MusicalKey) {
    setSelected(key)
    engine.audition(tonicChordNotes(key))
  }

  function checkKey() {
    if (!selected || !pulse || over || tried) return
    const scored = scoreKey(selected.tonic, selected.mode, truth.tonic, truth.mode)
    const all = [...guesses, { key: selected, points: stemPenalty(scored.points, revealed) }]
    const right = sameKey(selected, truth)
    setGuesses(all)
    engine.chime(right ? 'great' : scored.steps <= 1 ? 'okay' : 'miss')
    if (!right && next) return reveal(revealed + 1)
    reveal(STEMS.length)
    setOver(true)
    const scores = [
      { skill: 'meter' as const, points: pulse.meter },
      { skill: 'tempo' as const, points: pulse.tempo.points },
      { skill: 'key' as const, points: Math.max(...all.map((g) => g.points)) },
    ]
    onScored({
      total: roundTotal(scores.map((s) => s.points)),
      scores,
      tested: [{ kind: 'key', id: keyName(truth), missed: !sameKey(all[0]!.key, truth) }],
    })
  }

  if (band === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <Guide mood="encouraging" title="The band didn’t show up">
          {window.isSecureContext
            ? 'The instruments could not load. Check your connection and try again.'
            : 'This mode only works on a secure address: https, or localhost.'}
        </Guide>
        <Button variant="primary" className="self-start" onClick={() => setBand('loading')}>Try again</Button>
      </div>
    )
  }

  return (
    <div className="grid items-start gap-5 md:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-4">
        {over ? (
          <Guide mood={solved ? 'happy' : 'encouraging'} title={track.title}>
            <p>
              {solved ? 'You found it: ' : 'It was '}{keyName(truth)}, with {signatureText(truth)}.
            </p>
            <p>Switch the stems on and off to hear how each part points home.</p>
          </Guide>
        ) : pulse ? (
          <Guide
            mood={hint ? 'encouraging' : playing ? 'listening' : 'thinking'}
            title={hint ? hint.headline : 'Now find the key'}
          >
            {hint ? (
              <>
                <p>{hint.advice} The {STEM_NAMES[STEMS[revealed - 1]!]} joined to help.</p>
                <p className="mt-2"><Warmth steps={hint.steps} label={hint.warmth} /></p>
              </>
            ) : (
              <>
                <p>{METER_FACT[trueFeel]} {tempoFeedback(pulse.bpm, bpm, pulse.tempo.badge)}</p>
                <p>The bass is in. The last bar before the loop restarts lands on home.</p>
              </>
            )}
          </Guide>
        ) : (
          <Guide
            mood={missedFeels.length > 0 ? 'encouraging' : playing ? 'listening' : heard ? 'thinking' : 'ready'}
            title={missedFeels.length > 0 ? 'Not that one' : 'Just the drums'}
          >
            {missedFeels.length > 0
              ? `${meterHint(missedFeels.at(-1)!, trueFeel)} The bass joined to help.`
              : heard
                ? 'Tap along with your foot first. Then tell me how the beat moves and how fast it goes.'
                : 'A band is playing, but you only hear the drums. The rest joins as you go.'}
          </Guide>
        )}
        <StemMixer band={track.band} revealed={revealed} off={off} playing={playing !== null} onToggle={toggleStem} />
        <div className="flex flex-wrap gap-3">
          <Button variant={heard ? 'secondary' : 'primary'} disabled={band === 'loading'} onClick={togglePlay}>
            {band === 'loading' ? 'The band is setting up…' : playing ? 'Stop' : heard ? 'Play again' : 'Play the drums'}
          </Button>
          {pulse && !over && next && (
            <Button onClick={() => reveal(revealed + 1)}>Add the {STEM_NAMES[next]} (−10%)</Button>
          )}
        </div>
      </div>

      {!pulse ? (
        <section aria-label="Beat and tempo" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
          <h2 className="text-lg font-semibold">How does the beat move?</h2>
          <div className="-m-1">
            <Segmented
              label="Beat"
              value={feel ?? ''}
              options={FEELS.filter((f) => !missedFeels.includes(f.value))}
              onChange={(value) => value && setFeel(value)}
            />
          </div>
          <h2 className="text-lg font-semibold">How fast is it?</h2>
          <TapPad active={playing !== null} idleLabel="Press play, then tap along" onTap={tap} />
          <TempoDial value={bpmGuess} onChange={setBpmGuess} />
          <Button variant="primary" disabled={!heard || !feel} onClick={lockPulse}>
            {!heard ? 'Play the drums first' : !feel ? 'Pick how the beat moves' : `Lock in ${bpmGuess} BPM`}
          </Button>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          <CircleOfFifths
            selected={selected}
            tried={guesses.map((g) => g.key).filter((g) => !sameKey(g, truth))}
            answer={over ? truth : null}
            onSelect={selectKey}
          />
          {over ? (
            <TrackCard prompt={prompt} />
          ) : (
            <Button
              variant="primary"
              className="mx-auto w-full max-w-md"
              disabled={!selected || tried}
              onClick={checkKey}
            >
              {!selected ? 'Pick a key' : tried ? 'Pick another key' : `Check ${keyName(selected)}`}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function TrackCard({ prompt: { track, transpose } }: { prompt: UnmaskPrompt }) {
  const printed = keyName({ tonic: track.keyTonic, mode: track.tune.mode })
  return (
    <section aria-label="About this track" className="rounded-2xl bg-panel p-5 text-sm text-pretty text-muted">
      <p className="text-base font-semibold text-cream">{track.title}</p>
      <p>
        {track.composerOrTradition}, printed in {track.tune.book} ({track.tune.year}), {track.meter} time
        {transpose === 0 ? `, in ${printed}` : `. The book has it in ${printed}`}.
      </p>
      <p className="mt-2">
        {track.attribution} <a className="text-cream underline underline-offset-4" href="#/credits">All credits</a>
      </p>
    </section>
  )
}
