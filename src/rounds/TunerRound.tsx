import { useState } from 'react'
import { engine } from '../audio/engine'
import type { Score } from '../audio/types'
import { usePlayer } from '../audio/usePlayer'
import { PitchFader } from '../components/PitchFader'
import type { FaderMark } from '../components/PitchFader'
import { Guide } from '../components/Toneling'
import { Button } from '../components/ui'
import { Warmth } from '../components/Warmth'
import { atlasScore } from '../content/atlas'
import { INSTRUMENTS } from '../content/band'
import { attemptPoints, roundTotal } from '../game/scoring'
import { TUNER, TUNER_TRIES, centsText, inTune, scoreTuning, tuningHint } from '../game/tuner'
import type { TunerPrompt } from '../game/tuner'
import type { RoundProps } from './types'
import { useBand } from './useBand'

/** From memory you get the melody alone, and only its opening: short enough to keep in mind. */
function promptScore({ track, level }: TunerPrompt): Score {
  const score = atlasScore(track)
  if (level !== 3) return score
  const lengthBeats = Math.min(score.lengthBeats, 4 * track.tune.beatsPerBar)
  return {
    ...score,
    lengthBeats,
    events: score.events.filter((e) => e.voice === 'melody' && e.beat < lengthBeats),
  }
}

export function TunerRound({ prompt, onScored }: RoundProps<TunerPrompt>) {
  const { track, level, offset } = prompt
  const { reach, nudge } = TUNER[level]
  const memory = level === 3
  const { play, stop, playing } = usePlayer<'original' | 'tune'>()
  const band = useBand({ simple: true })
  const [heardOriginal, setHeardOriginal] = useState(false)
  const [heard, setHeard] = useState(false)
  const [shift, setShift] = useState(0)
  const [checks, setChecks] = useState<number[]>([])
  const [over, setOver] = useState(false)

  const last = checks.at(-1)
  const solved = last !== undefined && inTune(offset + last, level)
  const hint = last === undefined ? null : tuningHint(offset + last, level)
  const lead = INSTRUMENTS[track.band.melody].name.toLowerCase()

  function slide(cents: number) {
    setShift(cents)
    // The original always plays at its true pitch.
    if (playing !== 'original') engine.setMelodyDetune(offset + cents)
  }

  function toggleTune() {
    if (playing === 'tune') return stop()
    setHeard(true)
    play('tune', band.arrange(promptScore(prompt)), { detune: offset + shift })
  }

  function check() {
    if (over || checks.includes(shift)) return
    const all = [...checks, shift]
    const right = inTune(offset + shift, level)
    setChecks(all)
    engine.chime(right ? 'great' : scoreTuning(offset + shift, level) >= 500 ? 'okay' : 'miss')
    if (!right && all.length < TUNER_TRIES) return
    setOver(true)
    const points = Math.max(...all.map((s, i) => attemptPoints(scoreTuning(offset + s, level), i)))
    onScored({ total: roundTotal([points]), scores: [{ skill: 'tuning', points }], tested: [] })
  }

  if (band.trouble) return band.trouble

  const marks: FaderMark[] = checks
    .map((s, i): FaderMark => ({ value: s, label: String(i + 1), tone: 'missed' }))
    // At the end, only keep earlier tries that leave room for the green mark.
    .filter((m) => !over || Math.abs(m.value + offset) > reach * 0.25)
  if (over) marks.push({ value: -offset, label: 'In tune', tone: 'answer' })
  const left = TUNER_TRIES - checks.length

  return (
    <div className="flex flex-col gap-5">
      <Guide
        mood={solved ? 'happy' : hint ? 'encouraging' : playing ? 'listening' : heard ? 'thinking' : 'ready'}
        title={
          over
            ? solved ? (checks.length === 1 ? 'In tune at once!' : 'In tune!') : 'Not quite there'
            : hint ? hint.headline
            : memory ? `${track.title}, from memory` : `${track.title}, out of tune`
        }
      >
        {over ? (
          <>
            <p>
              You left it {centsText(offset + last!)}. A semitone, one key on the piano, is 100 cents.
            </p>
            <p>Slide away from the green mark and back again to hear it lock in.</p>
          </>
        ) : hint ? (
          <>
            <p>{hint.advice}</p>
            <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <Warmth steps={hint.steps} label={hint.warmth} />
              <span className="text-sm text-muted">{left} {left === 1 ? 'try' : 'tries'} left</span>
            </span>
          </>
        ) : memory ? (
          !heardOriginal
            ? 'First hear the opening at its true pitch, and hum its first note.'
            : heard
              ? 'Keep the true first note in your head. Slide until the tune starts on it.'
              : 'Now it comes back shifted. Play it, then slide it to where it was.'
        ) : heard ? (
          level === 1
            ? `Slide until the ${lead} sits in the same key as the band.`
            : `The ${lead} is only a little off. Listen for a sour, wobbling edge, and slide until it’s smooth.`
        ) : (
          `The band is fine, but the ${lead} got knocked out of tune. Play it, then slide it back.`
        )}
      </Guide>

      <div className="flex flex-wrap gap-3">
        {memory && (
          <Button
            variant={heardOriginal ? 'secondary' : 'primary'}
            disabled={band.loading}
            onClick={() => {
              if (playing === 'original') return stop()
              setHeardOriginal(true)
              play('original', { ...band.arrange(promptScore(prompt)), loop: false })
            }}
          >
            {band.loading ? 'The band is setting up…' : playing === 'original' ? 'Stop' : 'Hear the original'}
          </Button>
        )}
        <Button
          variant={heard || (memory && !heardOriginal) ? 'secondary' : 'primary'}
          disabled={band.loading || (memory && !heardOriginal)}
          onClick={toggleTune}
        >
          {band.loading && !memory
            ? 'The band is setting up…'
            : playing === 'tune' ? 'Stop'
            : memory ? 'Play the shifted tune' : heard ? 'Play again' : 'Play the tune'}
        </Button>
      </div>

      <PitchFader value={shift} reach={reach} nudge={nudge} marks={marks} disabled={!heard} onChange={slide} />

      {over ? (
        <p className="text-sm text-pretty text-muted">
          {track.composerOrTradition}. {track.attribution}{' '}
          <a className="text-cream underline underline-offset-4" href="#/credits">All credits</a>
        </p>
      ) : (
        <Button
          variant="primary"
          className="w-full sm:w-auto sm:min-w-64 sm:self-end"
          disabled={!heard || checks.includes(shift)}
          onClick={check}
        >
          {!heard ? 'Play the tune first' : checks.includes(shift) ? 'Move the slider first' : 'Check the tuning'}
        </Button>
      )}
    </div>
  )
}
