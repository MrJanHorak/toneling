import { useState } from 'react'
import { engine } from '../audio/engine'
import { ChallengeArt } from '../components/ChallengeArt'
import { Button, field } from '../components/ui'
import { dailyPuzzle, FIVE_COUNT, puzzleCode, puzzleStyle } from '../game/pitchFive'
import { useLocalDay } from '../useLocalDay'
import { useSave } from '../state/store'

const unlockAudio = () => {
  if (engine.getStatus() !== 'ready') void engine.unlock()
}

export function PitchFiveCard() {
  const today = dailyPuzzle(useLocalDay())
  const code = puzzleCode(today)
  const record = useSave().assignments.find(item => item.code === code)
  const [number, setNumber] = useState('')
  const index = Number(number) - 1
  const valid = Number.isInteger(index) && index >= 0 && index < FIVE_COUNT
  return <section className="rounded-2xl border border-sequence/40 bg-panel p-4 sm:p-6">
    <div className="flex items-center gap-3 sm:gap-5">
      <ChallengeArt kind="sequence" className="w-1/4 max-w-28 shrink-0" />
      <div className="mr-auto">
        <p className="text-sm font-semibold text-sequence">Daily puzzle #{today + 1} · {puzzleStyle(today)}</p>
        <h2 className="font-tape text-3xl text-tape">Pitch Five</h2>
        <p>Five notes. Five guesses. All 88 keys.</p>
      </div>
      <div className="hidden gap-1 sm:flex" aria-hidden="true">
        {['bg-key', 'bg-tuner', 'bg-odd', 'bg-good', 'bg-good'].map((color, i) =>
          <span key={i} className={'h-12 w-5 rounded-b-md border-b-4 border-black/20 ' + color} />)}
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-x-4">
      <a href={'#/a/' + code} onClick={unlockAudio} className="inline-flex min-h-11 items-center rounded-lg bg-sequence px-4 font-bold text-ink">
        {record?.totals.length ? 'See today’s puzzle result' : 'Play Pitch Five'}
      </a>
      <details>
        <summary className="cursor-pointer py-3 font-semibold underline underline-offset-4">Browse 1,200 puzzles</summary>
        <form className="flex flex-wrap items-end gap-2 pb-2" onSubmit={e => {
          e.preventDefault()
          if (valid) {
            unlockAudio()
            location.hash = '#/a/' + puzzleCode(index)
          }
        }}>
          <label className="grid gap-1 text-sm">Puzzle number
            <input type="number" inputMode="numeric" min="1" max={FIVE_COUNT} required placeholder="1–1200"
              className={field + ' w-32'} value={number} onChange={e => setNumber(e.target.value)} />
          </label>
          <Button type="submit" disabled={!valid}>Play {valid && puzzleStyle(index)}</Button>
          <Button variant="quiet" onClick={() => setNumber(String(1 + Math.floor(Math.random() * FIVE_COUNT)))}>Random number</Button>
        </form>
      </details>
    </div>
  </section>
}
