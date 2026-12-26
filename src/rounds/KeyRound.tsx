import { useState } from 'react'
import { engine } from '../audio/engine'
import { keyScore, tonicChordScore } from '../audio/scores'
import { usePlayer } from '../audio/usePlayer'
import { CircleOfFifths } from '../components/CircleOfFifths'
import { Guide } from '../components/Toneling'
import { Button, Toggle } from '../components/ui'
import { keyHint, signatureText } from '../game/feedback'
import type { KeyPrompt } from '../game/prompts'
import { attemptPoints, roundTotal, scoreKey } from '../game/scoring'
import { keyName, sameKey } from '../game/theory'
import type { MusicalKey } from '../game/theory'
import { updateSettings, useSave } from '../state/store'
import type { RoundProps } from './types'

const TRIES = 3

/** Warmth as filled pips: 6 = right signature, 0 = opposite side of the wheel. */
function Warmth({ steps, label }: { steps: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`h-3 w-4 rounded-[2px] ${i < 6 - steps ? 'bg-off' : 'bg-raised'}`} />
        ))}
      </span>
      {label}
    </span>
  )
}

export function KeyRound({ prompt, onScored }: RoundProps<KeyPrompt>) {
  const { cadence } = useSave().settings
  const { play, stop, playing } = usePlayer<'phrase' | 'chord'>()
  const [heard, setHeard] = useState(false)
  const [selected, setSelected] = useState<MusicalKey | null>(null)
  const [guesses, setGuesses] = useState<MusicalKey[]>([])

  const truth = prompt.key
  const last = guesses.at(-1)
  const solved = last !== undefined && sameKey(last, truth)
  const over = solved || guesses.length === TRIES
  const hint = last ? keyHint(last, truth) : null
  const selectedTried = selected !== null && guesses.some((g) => sameKey(g, selected))

  const pointsFor = (guess: MusicalKey, attempt: number) =>
    attemptPoints(scoreKey(guess.tonic, guess.mode, truth.tonic, truth.mode).points, attempt)

  function select(key: MusicalKey) {
    setSelected(key)
    // Hearing the tonic chord makes this playable without perfect pitch.
    if (playing !== 'phrase') play('chord', tonicChordScore(key))
  }

  function check() {
    if (!selected || over || selectedTried) return
    stop()
    const all = [...guesses, selected]
    setGuesses(all)
    const correct = sameKey(selected, truth)
    const { steps } = scoreKey(selected.tonic, selected.mode, truth.tonic, truth.mode)
    engine.chime(correct ? 'great' : steps <= 1 ? 'okay' : 'miss')
    if (!correct && all.length < TRIES) return
    const points = Math.max(...all.map(pointsFor))
    onScored({
      total: roundTotal([points]),
      scores: [{ skill: 'key', points }],
      tested: [{ kind: 'key', id: keyName(truth), missed: !sameKey(all[0]!, truth) }],
    })
  }

  const left = TRIES - guesses.length
  return (
    <div className="grid items-start gap-5 md:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-4">
        <Guide
          mood={
            playing === 'phrase' ? 'listening'
            : solved ? 'happy'
            : hint ? 'encouraging'
            : heard ? 'thinking' : 'ready'
          }
          title={over && !solved ? `It was ${keyName(truth)}` : hint?.headline}
        >
          {solved
            ? `${hint!.advice} ${keyName(truth)} has ${signatureText(truth)}.`
            : over
              ? `That key has ${signatureText(truth)}. Listen again and hum the last note: that’s home.`
              : hint
                ? hint.advice
                : heard
                  ? 'The last note is home. Touch keys on the wheel to hear their chord, and find the one that matches.'
                  : 'Play the tune and listen for the note where it comes to rest.'}
          {hint && !over && (
            <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <Warmth steps={hint.steps} label={hint.warmth} />
              <span className="text-sm text-muted">{left} {left === 1 ? 'try' : 'tries'} left</span>
            </span>
          )}
        </Guide>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={heard ? 'secondary' : 'primary'}
            onClick={() => {
              if (playing === 'phrase') return stop()
              setHeard(true)
              play('phrase', keyScore(prompt, cadence))
            }}
          >
            {playing === 'phrase' ? 'Stop' : heard ? 'Play again' : 'Play the tune'}
          </Button>
          <Toggle
            label="Chords first"
            checked={cadence}
            onChange={(value) => updateSettings({ cadence: value })}
          />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <CircleOfFifths
          selected={selected}
          tried={guesses.filter((g) => !sameKey(g, truth))}
          answer={over ? truth : null}
          onSelect={select}
        />
        {!over && (
          <Button
            variant="primary"
            className="mx-auto w-full max-w-md"
            disabled={!heard || !selected || selectedTried}
            onClick={check}
          >
            {!heard ? 'Play the tune first' : !selected ? 'Pick a key' : selectedTried ? 'Pick another key' : `Check ${keyName(selected)}`}
          </Button>
        )}
      </div>
    </div>
  )
}
