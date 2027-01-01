import { useState } from 'react'
import { engine } from '../audio/engine'
import { ChallengeArt } from '../components/ChallengeArt'
import { Button, Tape, accent, field } from '../components/ui'
import { dailyPuzzle, FIVE_COUNT, puzzleCode, puzzleStyle } from '../game/pitchFive'
import { useLocalDay } from '../useLocalDay'
import { useSave } from '../state/store'

const unlockAudio = () => {
  if (engine.getStatus() !== 'ready') void engine.unlock()
}

const linkButton =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold hover:brightness-110'

/** Balanced side-by-side partner for DailyCard in the Today row. */
export function PitchFiveCard() {
  const today = dailyPuzzle(useLocalDay())
  const code = puzzleCode(today)
  const record = useSave().assignments.find((item) => item.code === code)
  const done = !!record?.totals.length

  return (
    <section className="flex h-full flex-col items-center gap-5 rounded-2xl bg-panel p-6 sm:flex-row sm:gap-8 sm:p-8">
      <ChallengeArt kind="sequence" className="w-32 shrink-0 sm:w-40" />
      <div className="flex h-full flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
        <Tape as="h2" className="text-3xl sm:text-4xl">Pitch Five</Tape>
        <p className="max-w-prose text-pretty text-cream/90">
          {done
            ? `Finished puzzle #${today + 1} (${puzzleStyle(today)}). A new puzzle arrives tomorrow.`
            : `Puzzle #${today + 1} · ${puzzleStyle(today)}. Five notes, five guesses, all 88 keys.`}
        </p>
        <div className="mt-auto flex flex-col items-center gap-2 pt-1 sm:items-start">
          <a
            href={`#/a/${code}`}
            onClick={unlockAudio}
            className={`${linkButton} bg-sequence px-6 text-ink`}
          >
            {done ? 'See today’s result' : 'Play today’s puzzle'}
          </a>
          <p className="min-h-6 text-sm text-muted">
            {done ? 'Play more in Free practice' : 'Outside your daily streak'}
          </p>
        </div>
      </div>
    </section>
  )
}

/** Free-practice card matching the Channel strips, holding the 1,200-puzzle browser. */
export function PitchFivePracticeCard() {
  const [number, setNumber] = useState('')
  const index = Number(number) - 1
  const valid = Number.isInteger(index) && index >= 0 && index < FIVE_COUNT

  return (
    <section style={accent('sequence')} className="flex flex-col gap-3 rounded-2xl bg-panel p-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-muted">1,200 puzzles · 3 styles</p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Tape as="h3" className="text-xl">Pitch Five</Tape>
        <ChallengeArt kind="sequence" className="w-1/4 max-w-20 shrink-0" />
      </div>
      <p className="text-sm text-pretty text-cream/90">
        Dive into any puzzle from #1 to #1,200 across melodic, chord, and wide-jump phrases.
      </p>
      <form
        className="mt-auto flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) {
            unlockAudio()
            location.hash = '#/a/' + puzzleCode(index)
          }
        }}
      >
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={FIVE_COUNT}
            required
            aria-label="Puzzle number (1 to 1200)"
            placeholder="1–1200"
            className={`${field} min-w-0 flex-1`}
            value={number}
            onChange={(e) => setNumber(e.target.value)}
          />
          <Button
            variant="quiet"
            type="button"
            onClick={() => setNumber(String(1 + Math.floor(Math.random() * FIVE_COUNT)))}
          >
            Random
          </Button>
        </div>
        <Button type="submit" variant="primary" disabled={!valid} className="w-full bg-sequence text-sm text-ink">
          {valid ? `Play ${puzzleStyle(index)}` : 'Play puzzle'}
        </Button>
      </form>
    </section>
  )
}