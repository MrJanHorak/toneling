import { useState } from 'react'
import { engine } from '../audio/engine'
import { Button } from '../components/ui'
import { tappedBeats } from '../game/customMusic'

export function TapPattern({ bpm, count, apply }: {
  bpm: number; count: number; apply: (beats: number[]) => void
}) {
  const [times, setTimes] = useState<number[] | null>(null)
  const [error, setError] = useState('')
  async function begin() {
    setError('')
    await engine.unlock()
    if (engine.getStatus() !== 'ready') return setError('Could not start the audio clock. Try again.')
    engine.stop()
    setTimes([])
  }
  if (!times) return <div>
    <Button disabled={!Number.isInteger(bpm) || bpm < 60 || bpm > 160} onClick={() => void begin()}>Tap a pattern</Button>
    {error && <p role="alert">{error}</p>}
  </div>
  function tap(stamp: number) {
    if (engine.getStatus() !== 'ready') {
      setTimes(null)
      setError('Audio was interrupted. Start a new pattern.')
      return
    }
    const time = engine.audioTimeAt(stamp)
    setTimes(old => old && (!old.length || (time - old[0]!) * bpm < 60 * count) ? [...old, time] : old)
  }
  const beats = tappedBeats(times, bpm, count)
  return <div className="flex flex-col gap-2">
    <p>Tap the pad or focus it and press Space. Your first tap starts {count} beats at {bpm} BPM. Hits snap to the nearest sixteenth. Later taps outside the pattern are ignored.</p>
    <button type="button" className="min-h-24 touch-none rounded-xl bg-rhythm font-bold text-ink active:brightness-125"
      onPointerDown={e => { if (e.button === 0) tap(e.timeStamp) }}
      onKeyDown={e => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          if (!e.repeat) tap(e.timeStamp)
        }
      }}
      onClick={e => { if (!e.detail) tap(e.timeStamp) }}>Tap here</button>
    <div className="grid grid-cols-4 gap-2" aria-label="Pattern preview">
      {beats.map((mask, i) => <div key={i} className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map(slot => <span key={slot} className={mask & (1 << slot) ? 'h-3 rounded bg-rhythm' : 'h-3 rounded bg-raised'} />)}
      </div>)}
    </div>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!times.length} onClick={() => { apply(beats); setTimes(null) }}>Use pattern</Button>
      <Button onClick={() => setTimes([])}>Start over</Button>
      <Button variant="quiet" onClick={() => setTimes(null)}>Cancel</Button>
    </div>
  </div>
}
