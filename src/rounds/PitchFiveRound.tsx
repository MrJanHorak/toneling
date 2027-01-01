import { useAccount } from '../account/account'
import { useState } from 'react'
import { usePlayer } from '../audio/usePlayer'
import { FivePiano, FiveSlots } from '../components/FivePiano'
import { Button } from '../components/ui'
import { ShareText } from '../components/ShareText'
import { clues, fiveScore, isFive, markFive, pitchName, sharePitchFive, type Clue } from '../game/pitchFive'
import type { RoundResult } from '../game/result'

function resume(key: string): number[][] {
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(rows) && rows.length < 5 && rows.every(isFive)) return rows
  } catch { /* Storage is optional. */ }
  return []
}

export function PitchFiveRound({ id, answer, onScored }: { id: string; answer: number[]; onScored: (result: RoundResult) => void }) {
  const key = ['toneling', 'five', useAccount().user?.uid ?? 'guest', id, answer.join()].join(':')
  const [history, setHistory] = useState(() => resume(key))
  const [notes, setNotes] = useState<number[]>(() => history.at(-1) ?? [])
  const [cursor, select] = useState(() => notes.length ? Math.max(0, markFive(answer, notes).findIndex(m => m !== 'exact')) : 0)
  const [heard, setHeard] = useState(false)
  const [trying, setTrying] = useState(false)
  const { play, playing, stop } = usePlayer<'target' | 'key' | 'guess'>()
  const solved = history.at(-1)?.every((note, i) => note === answer[i])
  const done = solved || history.length === 5
  const duplicate = history.some(row => row.every((note, i) => note === notes[i]))
  const lastMarks = history.length ? markFive(answer, history.at(-1)!) : []

  const keyClues = new Map<number, Clue>()
  const matchedPitchClasses = new Set<number>()
  const rank: Record<Clue, number> = { exact: 4, move: 3, octave: 2, both: 1, miss: 0 }
  for (const row of history) {
    const marks = markFive(answer, row)
    row.forEach((note, i) => {
      const clue = marks[i]!
      if (clue !== 'miss') matchedPitchClasses.add(note % 12)
      const prev = keyClues.get(note)
      if (!prev || rank[clue] > rank[prev]) keyClues.set(note, clue)
    })
  }
  for (const [note, clue] of keyClues) {
    if (clue === 'miss' && matchedPitchClasses.has(note % 12)) keyClues.delete(note)
  }

  function nextOpenSlot(current: number, length: number) {
    if (length < 5) return length
    for (let offset = 1; offset <= 5; offset++) {
      const idx = (current + offset) % 5
      if (lastMarks[idx] !== 'exact') return idx
    }
    return current
  }

  function check() {
    if (done || !heard || duplicate || notes.length !== 5) return
    stop()
    const marks = markFive(answer, notes)
    const rows = [...history, notes]
    setHistory(rows)
    const next = marks.findIndex(m => m !== 'exact')
    const finished = next === -1 || rows.length === 5
    try {
      if (finished) sessionStorage.removeItem(key)
      else sessionStorage.setItem(key, JSON.stringify(rows))
    } catch { /* Keep playing in memory. */ }
    if (finished) {
      const total = next === -1 ? 5000 - history.length * 1000 : 0
      onScored({ total, scores: [{ skill: 'sequence', points: Math.round(total / 5) }], tested: [] })
    } else select(next)
  }

  return <section className="mx-auto grid w-full max-w-lg gap-3 rounded-2xl bg-panel p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-tape text-2xl text-tape" role="status">{solved ? 'Solved in ' + history.length + ' of 5' :
        done ? 'Out of guesses' : 'Guess ' + (history.length + 1) + ' of 5'}</p>
      <Button variant="primary" onClick={() => {
        if (playing === 'target') stop()
        else { play('target', fiveScore(answer)); setHeard(true) }
      }}>{playing === 'target' ? 'Stop' : heard ? 'Hear again' : 'Hear five notes'}</Button>
    </div>
    <div className="grid gap-1.5" aria-live="polite">
      {history.map((row, attempt) => {
        const marks = markFive(answer, row)
        return <div className="grid grid-cols-5 gap-1.5" key={attempt}>
          {row.map((note, i) => {
            const clue = clues[marks[i]!]
            return <span key={i} title={clue.text} className={'flex min-h-10 flex-wrap items-center justify-center gap-x-1 rounded-lg text-sm font-bold ' + clue.color}>
              {pitchName(note)} <span aria-hidden="true">{clue.symbol}</span><span className="sr-only">{clue.text}</span>
            </span>
          })}
        </div>
      })}
    </div>
    {done ? <div className="flex flex-col items-center gap-3">
      <p className="w-full rounded-xl bg-desk p-3 text-center font-bold">Answer · {answer.map(pitchName).join('  ')}</p>
      <ShareText label="Share grid" text={sharePitchFive(answer, history, !!solved)} />
    </div> : <>
      <p className="text-sm text-muted">
        {!heard ? 'Listen first. Then find the five keys in order.'
          : trying ? 'Try keys is on — tap any key to listen without changing your guess.'
            : duplicate ? 'Your last notes carry over. Select a slot to change it.'
              : 'Choose a slot to edit it, then play a key.'}
      </p>
      <FiveSlots notes={notes} cursor={cursor} select={select} />
      <div role="group" aria-label="Piano key mode" className="grid grid-cols-2 gap-1.5 rounded-lg bg-desk p-1">
        <button type="button" aria-pressed={!trying} onClick={() => setTrying(false)}
          className={'min-h-10 rounded-md px-3 text-sm font-semibold transition-colors ' + (!trying ? 'bg-sequence text-ink' : 'text-muted hover:text-cream')}>
          Place note
        </button>
        <button type="button" aria-pressed={trying} onClick={() => setTrying(true)}
          className={'min-h-10 rounded-md px-3 text-sm font-semibold transition-colors ' + (trying ? 'bg-key text-ink' : 'text-muted hover:text-cream')}>
          Try keys
        </button>
      </div>
      <FivePiano keyClues={keyClues} press={key => {
        play('key', fiveScore([key]))
        if (trying) return
        const copy = [...notes]
        copy[cursor] = key
        setNotes(copy)
        select(nextOpenSlot(cursor, copy.length))
      }} />
      <div className="flex flex-wrap gap-2">
        <Button className="grow" disabled={!notes.length} onClick={() => playing === 'guess' ? stop() : play('guess', fiveScore(notes))}>
          {playing === 'guess' ? 'Stop guess' : 'Hear guess'}
        </Button>
        <Button variant="primary" className="grow" disabled={!heard || notes.length !== 5 || duplicate} onClick={check}>Check guess</Button>
      </div>
    </>}
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs">
      {Object.values(clues).map(clue => <span key={clue.text} className="inline-flex items-center gap-1">
        <span aria-hidden="true" className={'grid size-5 place-items-center rounded font-bold ' + clue.color}>{clue.symbol}</span>{clue.text}
      </span>)}
    </div>
  </section>
}
