import { useState } from 'react'
import { engine } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { FIVE_COUNT, PIANO, fiveScore, pitchName, pitchPuzzle, type Clue } from '../game/pitchFive'
import { Button } from './ui'

export function FiveSlots({ notes, cursor, select }: { notes: number[]; cursor: number; select: (i: number) => void }) {
  return <div className="grid grid-cols-5 gap-1.5">
    {Array.from({ length: 5 }, (_, i) => {
      const label = notes[i] === undefined ? '' : pitchName(notes[i]!)
      return <button type="button" key={i} disabled={i > notes.length} onClick={() => select(i)}
        aria-label={`Note ${i + 1}, ${label || 'empty'}`} aria-pressed={i === cursor}
        className={'min-h-12 rounded-lg border-2 text-lg font-bold ' + (i === cursor ? 'border-sequence bg-sequence/15' : 'border-line bg-raised')}>
        {label || <span className="text-sm text-muted">{i + 1}</span>}
      </button>
    })}
  </div>
}

const KEY_TINT: Record<Clue, string> = {
  exact: 'bg-good text-ink shadow-[inset_0_-5px_0_rgba(0,0,0,0.2)]',
  move: 'bg-key text-ink shadow-[inset_0_-5px_0_rgba(0,0,0,0.2)]',
  octave: 'bg-tuner text-ink shadow-[inset_0_-5px_0_rgba(0,0,0,0.2)]',
  both: 'bg-odd text-ink shadow-[inset_0_-5px_0_rgba(0,0,0,0.2)]',
  miss: 'bg-line/70 text-cream/60',
}

// One octave at a time keeps even the accidentals usable on a phone.
export function FivePiano({ press, keyClues }: { press: (key: number) => void; keyClues?: ReadonlyMap<number, Clue> }) {
  const [octave, setOctave] = useState(4)
  const keys = PIANO.filter(key => Math.floor(key / 12) - 1 === octave)
  const white = keys.filter(key => !pitchName(key).includes('#'))
  return <div className="grid gap-2">
    <div className="flex items-center justify-between text-sm">
      <strong>Octave {octave}</strong>
      <span className="text-muted">{octave === 4 ? 'C4 is middle C' : 'A0 to C8'}</span>
    </div>
    <div role="group" aria-label="Octave" className="grid grid-cols-9 gap-0.5">
      {Array.from({ length: 9 }, (_, i) => <button type="button" key={i} aria-label={'Octave ' + i} aria-pressed={i === octave}
        onClick={() => setOctave(i)} className={'min-h-11 rounded-md font-bold ' + (i === octave ? 'bg-sequence text-ink' : 'bg-raised hover:bg-line')}>{i}</button>)}
    </div>
    <div className="relative flex h-32 gap-px rounded-lg bg-black" role="group" aria-label="Piano keys">
      {keys.map(key => {
        const label = pitchName(key)
        const black = label.includes('#')
        const left = white.filter(k => k < key).length / white.length * 100
        const clue = keyClues?.get(key)
        const tint = clue ? KEY_TINT[clue] : black ? 'bg-desk text-cream' : 'bg-tape text-ink shadow-[inset_0_-5px_0_#ab9d80]'
        return <button type="button" key={key} onClick={() => press(key)} aria-label={label}
          style={black ? { left: left + '%', width: 'min(12%, 3.5rem)' } : undefined}
          className={'flex items-end justify-center rounded-b-md pb-2 font-bold active:bg-sequence active:text-ink ' +
            (black ? 'absolute top-0 z-10 h-3/5 -translate-x-1/2 text-xs shadow-md ring-1 ring-black ' : 'flex-1 text-sm ') +
            tint}>
          {label}
        </button>
      })}
    </div>
  </div>
}

export function FiveEditor({ notes, change }: { notes: number[]; change: (notes: number[]) => void }) {
  const [cursor, select] = useState(0)
  const { play, playing, stop } = usePlayer<'preview' | 'key'>()
  const [error, setError] = useState(false)
  async function sound(keys: number[], id: 'preview' | 'key') {
    try {
      if (engine.getStatus() !== 'ready') await engine.unlock()
      play(id, fiveScore(keys))
      setError(false)
    } catch { setError(true) }
  }
  return <div className="col-span-2 grid min-w-0 gap-3 rounded-xl bg-desk p-2 sm:col-span-4 sm:max-w-lg sm:p-4">
    <p className="text-sm">Pick a slot and play a key to replace it. Players have five guesses.</p>
    <FiveSlots notes={notes} cursor={cursor} select={select} />
    <FivePiano press={key => {
      change(notes.map((note, i) => i === cursor ? key : note))
      select((cursor + 1) % 5)
      void sound([key], 'key')
    }} />
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => playing === 'preview' ? stop() : void sound(notes, 'preview')}>
        {playing === 'preview' ? 'Stop' : 'Preview five notes'}
      </Button>
      <Button variant="quiet" onClick={() => { stop(); change(pitchPuzzle(Math.floor(Math.random() * FIVE_COUNT))); select(0) }}>Draw a puzzle</Button>
    </div>
    {error && <p role="alert">Turn sound on from Home to preview.</p>}
  </div>
}
