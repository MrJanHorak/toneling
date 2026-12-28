import { useDailyMode } from './DailyMode'
import { useEffect, useEffectEvent, useState } from 'react'
import { engine } from '../audio/engine'
import { droneScore, sequenceScore } from '../audio/scores'
import { useMicrophone } from '../audio/useMicrophone'
import { usePlayer } from '../audio/usePlayer'
import { NoteSlots } from '../components/NoteSlots'
import type { Slot } from '../components/NoteSlots'
import { MicToggle } from '../components/MicToggle'
import { SingMeter } from '../components/SingMeter'
import { Guide } from '../components/Toneling'
import { Button, Toggle } from '../components/ui'
import type { SequencePrompt } from '../game/prompts'
import type { SungNote } from '../game/singing'
import { attemptPoints, roundTotal, scoreContour, scoreSequence } from '../game/scoring'
import { intervalBetween, keyName, stepLabel } from '../game/theory'
import type { Direction, Step } from '../game/theory'
import { useSave } from '../state/store'
import type { RoundProps } from './types'

const TRIES = 2

const DIRECTIONS: { value: Direction; arrow: string; name: string; key: string }[] = [
  { value: 1, arrow: '↑', name: 'Up', key: 'ArrowUp' },
  { value: 0, arrow: '→', name: 'Same', key: 'ArrowRight' },
  { value: -1, arrow: '↓', name: 'Down', key: 'ArrowDown' },
]

/** A line about intonation for those who sang. */
function sungAdvice(cents: readonly number[]): string {
  if (cents.length === 0) return ''
  const mean = Math.round(cents.reduce((a, b) => a + b, 0) / cents.length)
  if (Math.abs(mean) <= 10) return ' You sang right in tune.'
  return ` You sang about ${Math.abs(mean)} cents too ${mean > 0 ? 'high' : 'low'} on average.`
}

/** Runs shape (tier 0) and scale-degree rounds: both fill slots from a row of choices. */
export function SequenceRound({ prompt, onScored }: RoundProps<SequencePrompt>) {
  const daily = useDailyMode()
  const { pitchLabels } = useSave().settings
  const { play, stop, playing, marker } = usePlayer<'melody' | 'answer' | 'drone'>()
  const { key, steps, contour, strong, choices } = prompt
  const gap = prompt.missing
  const shapeOnly = prompt.tier === 0
  const truth: readonly number[] = shapeOnly ? contour : steps

  const [heard, setHeard] = useState(false)
  const [skeleton, setSkeleton] = useState(false)
  const [answer, setAnswer] = useState<(number | null)[]>(() => truth.map((value, i) => gap === undefined || i === gap ? null : value))
  const [cursor, setCursor] = useState(gap ?? 0)
  const [checked, setChecked] = useState<{ answer: number[]; correct: boolean[] }[]>([])
  const [points, setPoints] = useState<number | null>(null)

  const mic = useMicrophone()
  /** How far off the sung notes were, in cents. */
  const [sung, setSung] = useState<number[]>([])

  const last = checked.at(-1)
  const over = points !== null
  const solved = last?.correct.every(Boolean) ?? false
  const complete = answer.every((a) => a !== null)
  const unchanged = last !== undefined && last.answer.every((a, i) => a === answer[i])
  const locked = (i: number) => (gap !== undefined && i !== gap) || (last?.correct[i] ?? false)
  // Singing fills open slots and marked mistakes, then rests until the next check.
  const toSing = truth.some((_, i) => answer[i] === null || (last && !last.correct[i] && last.answer[i] === answer[i]))
  const label = (step: Step) => stepLabel(step, key, pitchLabels)

  function fill(value: number) {
    if (over || !heard) return
    const next = answer.with(cursor, value)
    setAnswer(next)
    // On to the next open slot, wrapping around. Slots already confirmed are skipped.
    const order = truth.map((_, i) => (cursor + 1 + i) % truth.length)
    const target =
      order.find((i) => next[i] === null) ??
      order.find((i) => i > cursor && !locked(i)) ??
      cursor
    setCursor(target)
  }

  function sing({ step, cents }: SungNote) {
    fill(step)
    setSung([...sung, cents])
  }

  function erase() {
    if (over) return
    const target =
      answer[cursor] !== null && !locked(cursor)
        ? cursor
        : answer.findLastIndex((a, i) => i < cursor && a !== null && !locked(i))
    if (target < 0) return
    setAnswer(answer.with(target, null))
    setCursor(target)
  }

  function check() {
    if (over || !complete || unchanged) return
    stop()
    const given = answer as number[]
    const score = (a: number[]) =>
      gap !== undefined ? (a[gap] === steps[gap] ? 1000 : 0) : shapeOnly ? scoreContour(a as Direction[], contour).points : scoreSequence(a, steps).points
    const correct = truth.map((t, i) => given[i] === t)
    const attempts = [...checked, { answer: given, correct }]
    setChecked(attempts)
    const right = correct.every(Boolean)
    engine.chime(right ? 'great' : score(given) >= 500 ? 'okay' : 'miss')
    if (!right && attempts.length < TRIES) {
      setCursor(correct.indexOf(false))
      return
    }
    const best = Math.max(...attempts.map((a, i) => attemptPoints(score(a.answer), i)))
    setPoints(best)
    onScored({
      total: roundTotal([best]),
      scores: [{ skill: 'sequence', points: best }],
      // The first answer shows which moves were really heard. Repeated notes aren't intervals.
      tested: shapeOnly || gap !== undefined ? [] : steps.slice(1).flatMap((step, i) => {
        const before = steps[i]!
        const [a, b] = attempts[0]!.answer.slice(i, i + 2) as [number, number]
        return step === before ? [] : [{
          kind: 'interval' as const,
          id: intervalBetween(before, step, key.mode),
          missed: b - a !== step - before,
        }]
      }),
    })
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    // Leave form controls and open dialogs alone.
    if (e.ctrlKey || e.metaKey || e.altKey || over) return
    if ((e.target as Element).closest?.('select, input, dialog')) return
    const direction = DIRECTIONS.find((d) => d.key === e.key)
    const step = Number(e.key)
    if (shapeOnly && direction) fill(direction.value)
    else if (!shapeOnly && choices.includes(step)) fill(step)
    else if (e.key === 'Backspace') erase()
    else return
    e.preventDefault()
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  // ------------------------------------------------------------ Slots

  const low = Math.min(...choices)
  const span = Math.max(...choices) - low
  function feedbackFor(i: number): Slot['feedback'] {
    if (!last || last.answer[i] !== answer[i]) return undefined
    if (last.correct[i]) return { tone: 'right', text: 'right' }
    if (over) {
      const t = truth[i]!
      return { tone: 'wrong', text: `was ${shapeOnly ? DIRECTIONS.find((d) => d.value === t)!.name.toLowerCase() : label(t)}` }
    }
    return { tone: 'wrong', text: daily || gap !== undefined || shapeOnly ? 'not quite' : truth[i]! > answer[i]! ? 'higher ↑' : 'lower ↓' }
  }
  const slots = answer.map((value, i): Slot => {
    if (shapeOnly) {
      const direction = DIRECTIONS.find((d) => d.value === value)
      return {
        text: direction?.arrow ?? null,
        height: direction ? (direction.value + 1) / 2 : null,
        feedback: feedbackFor(i),
      }
    }
    return {
      text: value === null ? null : label(value),
      height: value === null ? null : (value - low) / span,
      feedback: feedbackFor(i),
      strong: skeleton && strong[i],
    }
  })

  // An arrow describes the move into the next note, so it lights when that note plays.
  const playingSlot = marker === null || playing === 'drone' ? null : shapeOnly ? marker - 1 : marker
  const rightCount = last?.correct.filter(Boolean).length ?? 0
  const noun = shapeOnly ? 'moves' : 'notes'

  return (
    <div className="flex flex-col gap-5">
      <Guide
        mood={
          playing ? 'listening'
          : solved ? 'happy'
          : last ? 'encouraging'
          : heard ? 'thinking' : 'ready'
        }
        title={
          solved
            ? checked.length === 1 ? 'Got it in one!' : 'You got there!'
            : last ? `${rightCount} of ${truth.length} ${noun} right`
            : shapeOnly ? `${steps.length} notes: which way do they move?`
            : `${steps.length} notes in ${keyName(key)}`
        }
      >
        {over
          ? shapeOnly
            ? 'Next time, trace the line in the air with a finger as it plays.'
            : `It went ${steps.map(label).join(', ')}.${sungAdvice(sung)}`
          : last
            ? shapeOnly
              ? 'Change the marked moves and check again.'
              : gap !== undefined ? 'Try another pitch for the missing note.' : daily ? 'Listen again and change the marked notes.' : 'The hints say where to aim. Change those notes and check again.'
            : gap !== undefined ? 'Listen to the full melody. Which note belongs in the empty slot?'
            : prompt.memory ? 'Remember the whole melody and enter it in order. Each set grows from three to eight notes.'
            : !heard
              ? shapeOnly
                ? 'First comes a chord, then the melody. Follow the melody up, down, or staying put.'
                : `First comes the home chord, then the melody. ${label(1)} is home.`
              : shapeOnly
                ? 'Fill in one arrow for each move between notes.'
                : skeleton
                  ? 'Now you hear only the strong beats. Place those first, then fill in between.'
                  : 'Sing each note, then slide down to home and count the steps.'}
      </Guide>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={heard ? 'secondary' : 'primary'}
          onClick={() => {
            if (playing === 'melody') return stop()
            setHeard(true)
            play('melody', sequenceScore(prompt, { skeleton: skeleton && !over }))
          }}
        >
          {playing === 'melody' ? 'Stop' : heard ? 'Play again' : 'Play the melody'}
        </Button>
        {over && !solved && !shapeOnly ? (
          <Button onClick={() => play('answer', sequenceScore(prompt, { answer: last!.answer }))}>
            Hear my answer
          </Button>
        ) : (
          <Button onClick={() => (playing === 'drone' ? stop() : play('drone', droneScore(key)))}>
            {playing === 'drone' ? 'Stop drone' : 'Replay tonic drone'}
          </Button>
        )}
        {!daily && gap === undefined && !prompt.memory && !over && !shapeOnly && <Toggle label="Skeleton hint" checked={skeleton} onChange={setSkeleton} />}
      </div>

      <NoteSlots
        slots={slots}
        cursor={over || !heard ? null : cursor}
        playing={playingSlot}
        itemName={shapeOnly ? 'Move' : 'Note'}
        onPick={(i) => !locked(i) && setCursor(i)}
      />

      {!over && !shapeOnly && (
        <div className="flex flex-col gap-3">
          <MicToggle
            label="Sing it"
            status={mic.status}
            tip="Any octave is fine. Leave a short gap between two equal notes."
            onToggle={mic.toggle}
          />
          {mic.on && (
            <SingMeter
              active={heard && playing === null && toSing}
              idleText={!heard ? 'Play the melody first' : playing ? 'I listen once the sound stops' : 'All set. Check your answer'}
              keyOf={key}
              choices={choices}
              label={label}
              onNote={sing}
            />
          )}
        </div>
      )}

      {!over && (
        <>
          <div
            role="group"
            aria-label={shapeOnly ? 'Directions' : 'Scale degrees'}
            className={`grid gap-2 ${
              shapeOnly || choices.length === 3 ? 'grid-cols-3'
              : choices.length === 5 ? 'grid-cols-5' : 'grid-cols-4 sm:grid-cols-8'
            }`}
          >
            {shapeOnly
              ? DIRECTIONS.map((d) => (
                  <Button key={d.value} disabled={!heard} className="min-h-14 text-lg" onClick={() => fill(d.value)}>
                    {d.arrow} {d.name}
                  </Button>
                ))
              : choices.map((step) => (
                  <Button key={step} disabled={!heard} className="min-h-14 px-1 text-lg" onClick={() => fill(step)}>
                    {label(step)}
                  </Button>
                ))}
          </div>
          <div className="flex gap-3">
            <Button disabled={answer.every((a, i) => a === null || locked(i))} onClick={erase}>Undo</Button>
            <Button variant="primary" className="grow" disabled={!complete || unchanged} onClick={check}>
              {!heard ? 'Play the melody first' : !complete ? 'Fill every slot' : unchanged ? 'Change a marked slot' : 'Check'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
