import { useState } from 'react'
import { engine } from '../audio/engine'
import { oddScore } from '../audio/scores'
import { usePlayer } from '../audio/usePlayer'
import { Guide } from '../components/Toneling'
import { Button } from '../components/ui'
import { ODD_POINTS } from '../game/odd'
import type { OddKind, OddPrompt } from '../game/odd'
import { roundTotal } from '../game/scoring'
import type { RoundProps } from './types'
import { useBand } from './useBand'

type ClipId = `clip-${number}`

const ASK: Record<OddKind, string> = {
  sound: 'Which one is played on another instrument?',
  chord: 'Which chord has another mood?',
  rhythm: 'Which rhythm is different?',
  tune: 'Which tune takes a wrong turn?',
}

export function OddRound({ prompt, onScored }: RoundProps<OddPrompt>) {
  const { kind, clips, odd, hints, why } = prompt
  const { play, stop, playing } = usePlayer<ClipId>()
  const band = useBand({ needed: kind === 'sound', simple: false })
  const [selected, setSelected] = useState<number | null>(null)
  const [heard, setHeard] = useState<ReadonlySet<number>>(new Set())
  const [picks, setPicks] = useState<number[]>([])

  const solved = picks.at(-1) === odd
  const over = solved || picks.length === ODD_POINTS.length
  const tried = selected !== null && picks.includes(selected)

  function playClip(i: number) {
    setHeard((old) => new Set(old).add(i))
    return play(`clip-${i}`, oddScore(prompt, i))
  }

  async function playAll() {
    for (let i = 0; i < clips.length; i++) {
      // False when stopped, replaced by another clip, or gone from the screen.
      if (!(await playClip(i).done)) return
    }
  }

  function check() {
    if (selected === null || tried || over) return
    stop()
    const all = [...picks, selected]
    const right = selected === odd
    setPicks(all)
    setSelected(null)
    engine.chime(right ? 'great' : 'miss')
    if (!right && all.length < ODD_POINTS.length) return
    const points = right ? ODD_POINTS[all.length - 1]! : 0
    onScored({ total: roundTotal([points]), scores: [{ skill: 'oddity', points }], tested: [] })
  }

  if (band.trouble) return band.trouble

  const left = ODD_POINTS.length - picks.length
  return (
    <div className="flex flex-col gap-5">
      <Guide
        mood={solved ? 'happy' : picks.length > 0 ? 'encouraging' : playing !== null ? 'listening' : heard.size > 0 ? 'thinking' : 'ready'}
        title={
          solved ? (picks.length === 1 ? 'Sharp ears!' : 'You found it!')
          : over ? `It was number ${odd + 1}`
          : picks.length > 0 ? `Number ${picks.at(-1)! + 1} is one of the four`
          : ASK[kind]
        }
      >
        {over ? (
          `${why} Tap the numbers to compare them again.`
        ) : picks.length > 0 ? (
          <>
            <p>{hints[picks.length - 1]}</p>
            <p className="mt-1 text-sm text-muted">{left} {left === 1 ? 'try' : 'tries'} left</p>
          </>
        ) : (
          'Four of these five match. Play them all, tap a number to hear it again, then pick the odd one out.'
        )}
      </Guide>

      <Button
        variant={heard.size > 0 ? 'secondary' : 'primary'}
        className="self-start"
        disabled={band.loading}
        onClick={() => (playing === null ? void playAll() : stop())}
      >
        {band.loading ? 'The band is setting up…' : playing !== null ? 'Stop' : heard.size > 0 ? 'Play all again' : 'Play all five'}
      </Button>

      <ol className="grid grid-cols-5 gap-2 sm:gap-3">
        {clips.map((_, i) => {
          const verdict = over && i === odd ? 'odd' : over || picks.includes(i) ? 'match' : null
          return (
            <li key={i} className="flex flex-col gap-1.5 text-center">
              <button
                type="button"
                disabled={band.loading}
                aria-label={`Clip ${i + 1}${verdict ? `, ${verdict === 'odd' ? 'the odd one' : 'one of the four'}` : ''}`}
                aria-pressed={selected === i}
                data-playing={playing === `clip-${i}` || undefined}
                onClick={() => {
                  if (!over && !picks.includes(i)) setSelected(i)
                  playClip(i)
                }}
                className={`h-24 rounded-2xl text-3xl font-bold ring-2 ring-inset data-playing:brightness-125 sm:h-32 ${
                  verdict === 'odd' ? 'bg-good text-ink ring-good'
                  : verdict === 'match' ? 'bg-panel text-muted ring-line'
                  : 'bg-raised text-cream ring-line aria-pressed:bg-(--accent) aria-pressed:text-ink aria-pressed:ring-(--accent)'
                }`}
              >
                {i + 1}
              </button>
              <span className="h-5 text-sm text-muted" aria-hidden="true">
                {playing === `clip-${i}` ? '♪' : verdict === 'odd' ? 'odd' : verdict === 'match' ? 'match' : ''}
              </span>
            </li>
          )
        })}
      </ol>

      {!over && (
        <Button
          variant="primary"
          className="w-full sm:w-auto sm:min-w-64 sm:self-end"
          disabled={selected === null}
          onClick={check}
        >
          {heard.size === 0 ? 'Play them first' : selected === null ? 'Tap a number' : `Number ${selected + 1} is the odd one`}
        </Button>
      )}
    </div>
  )
}

export function ListeningQuiz({ prompt, onScored }: RoundProps<OddPrompt>) {
  const { labels, answer, triad } = prompt.quiz!
  const { play, stop, playing } = usePlayer<string>()
  const [heard, setHeard] = useState<number[]>([])
  const [picks, setPicks] = useState<number[]>([])
  const sounds = triad ? ['Play chord'] : ['Original', 'Changed']
  const solved = picks.includes(answer)
  const done = solved || picks.length === 2
  function choose(i: number) {
    stop()
    const next = [...picks, i]
    setPicks(next)
    engine.chime(i === answer ? 'great' : 'miss')
    if (i !== answer && next.length < 2) return
    const points = i === answer ? ODD_POINTS[picks.length]! : 0
    onScored({ total: roundTotal([points]), scores: [{ skill: 'oddity', points }], tested: [] })
  }
  return <section className="flex flex-col gap-4">
    <Guide mood={solved ? 'happy' : 'thinking'} title={triad ? 'Chord Detective' : 'Find the Mistake'}>
      {done ? (solved ? 'Correct! ' : 'Answer: ') + labels[answer] : picks.length ? 'Listen again. One try left.'
        : triad ? 'What kind of chord do you hear?' : 'Compare the two melodies. Which note changed?'}
    </Guide>
    <div className="flex flex-wrap gap-2">{sounds.map((name, i) =>
      <Button key={name} onClick={() => {
        if (playing === name) return stop()
        const playback = play(name, triad ? { bpm: 80, lengthBeats: 2, events: [
          { voice: 'harmony', beat: 0, durationBeats: 1.8, midi: triad },
        ] } : oddScore(prompt, i))
        void playback.done.then(finished => {
          if (finished) setHeard(old => old.includes(i) ? old : [...old, i])
        })
      }}>{playing === name ? 'Stop' : name}</Button>)}</div>
    <div className="grid grid-cols-2 gap-2">{labels.map((label, i) =>
      <Button key={label} disabled={done || heard.length < sounds.length || picks.includes(i)}
        onClick={() => choose(i)}>{label}</Button>)}</div>
  </section>
}
