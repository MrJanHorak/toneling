import { useState } from 'react'
import { engine } from '../audio/engine'
import { oddScore, rhythmScore, sequenceScore } from '../audio/scores'
import { Button } from '../components/ui'
import { customPrompt, validCustom, type CustomMusic } from '../game/customMusic'

export const starterMusic: Record<CustomMusic['kind'], CustomMusic> = {
  rhythm: { kind: 'rhythm', bpm: 96, beats: [1, 5, 3, 5] },
  melody: { kind: 'melody', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2] },
  'odd-rhythm': { kind: 'odd-rhythm', bpm: 96, beats: [1, 5, 3, 5], changedBeat: 1, changedMask: 7 },
  'odd-melody': { kind: 'odd-melody', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2], changedNote: 2, changedStep: 4 },
  tempo: { kind: 'tempo', bpm: 96, beats: [1, 5, 3, 5] },
  tuner: { kind: 'tuner', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2], offset: 200 },
  sing: { kind: 'sing', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2] },
}

const inputStyle = 'min-h-11 rounded-lg bg-raised px-2 text-cream ring-1 ring-line ring-inset'

export function CustomMusicEditor({ value, onChange }: { value: CustomMusic; onChange: (value: CustomMusic) => void }) {
  const [error, setError] = useState('')

  async function preview(variant = false) {
    setError('')
    if (!validCustom(value)) return setError('Finish the music and choose a tempo from 60 to 160 BPM.')
    await engine.unlock()
    if (engine.getStatus() !== 'ready') return setError('Sound could not start. Try turning sound on first.')
    const prompt = customPrompt(value, 'preview')
    engine.stop()
    if ('custom' in prompt) {
      if (prompt.custom === 'tempo') engine.play(rhythmScore(prompt.rhythm, { withPattern: true }))
      else engine.play(sequenceScore(prompt.melody), prompt.custom === 'tuner' ? { detune: prompt.offset } : undefined)
    } else if (prompt.skill === 'rhythm') engine.play(rhythmScore(prompt, { withPattern: true }))
    else if (prompt.skill === 'sequence') engine.play(sequenceScore(prompt))
    else engine.play(oddScore(prompt, variant ? prompt.odd : (prompt.odd + 1) % 5))
  }

  const setBeat = (beat: number, slot: number) => {
    if (!('beats' in value)) return
    const beats = value.beats.with(beat, value.beats[beat]! ^ (1 << slot))
    if (!(beats[0]! & 1)) return
    onChange({ ...value, beats })
  }

  return (
    <div className="col-span-2 flex flex-col gap-3 rounded-xl bg-desk p-3 sm:col-span-4">
      <label className="flex items-center gap-3 text-sm">Tempo
        <input className={`${inputStyle} w-24`} type="number" min="60" max="160" value={value.bpm}
          onChange={(event) => onChange({ ...value, bpm: Number(event.target.value) } as CustomMusic)} />
        BPM
      </label>
      {'beats' in value ? <>
        <p className="text-sm text-muted">Tap the squares to place hits on four beats. The first hit anchors the pattern.</p>
        <div className="grid grid-cols-4 gap-2">
          {value.beats.map((mask, beat) => <div key={beat} role="group" aria-label={`Beat ${beat + 1}`} className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((slot) => <button key={slot} type="button" aria-label={`Beat ${beat + 1}, slot ${slot + 1}`}
              aria-pressed={Boolean(mask & (1 << slot))} onClick={() => setBeat(beat, slot)}
              className="min-h-11 rounded-md bg-raised aria-pressed:bg-rhythm aria-pressed:text-ink">{slot === 0 ? beat + 1 : '·'}</button>)}
          </div>)}
        </div>
        {value.kind === 'odd-rhythm' && <div className="flex flex-wrap items-center gap-3 text-sm">
          <label>Change beat <select className={inputStyle} value={value.changedBeat} onChange={(event) => onChange({ ...value, changedBeat: Number(event.target.value) })}>
            {[0, 1, 2, 3].map((beat) => <option key={beat} value={beat}>{beat + 1}</option>)}
          </select></label>
          <div role="group" aria-label={`Different hits for beat ${value.changedBeat + 1}`} className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((slot) => <button key={slot} type="button" aria-label={`Different beat, slot ${slot + 1}`}
              aria-pressed={Boolean(value.changedMask & (1 << slot))}
              onClick={() => onChange({ ...value, changedMask: value.changedMask ^ (1 << slot) })}
              className="min-h-11 min-w-11 rounded-md bg-raised aria-pressed:bg-odd aria-pressed:text-ink">{slot + 1}</button>)}
          </div>
        </div>}
      </> : <>
        <p className="text-sm text-muted">Write four to eight scale notes. Choose each note’s length in beats.</p>
        <div className="flex flex-wrap gap-2">
          {value.notes.map((note, index) => <div key={index} className="flex flex-col gap-1 rounded-lg bg-panel p-2 text-xs">
            <label>Note {index + 1}<select className={inputStyle} value={note} onChange={(event) => onChange({ ...value, notes: value.notes.with(index, Number(event.target.value)) })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => <option key={step} value={step}>{step}</option>)}
            </select></label>
            <label>Beats<select className={inputStyle} value={value.lengths[index]} onChange={(event) => onChange({ ...value, lengths: value.lengths.with(index, Number(event.target.value)) })}>
              {[0.5, 1, 2].map((length) => <option key={length} value={length}>{length}</option>)}
            </select></label>
          </div>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={value.notes.length >= 8} onClick={() => onChange({ ...value, notes: [...value.notes, 1], lengths: [...value.lengths, 1] })}>Add note</Button>
          <Button disabled={value.notes.length <= 4} onClick={() => onChange({ ...value, notes: value.notes.slice(0, -1), lengths: value.lengths.slice(0, -1) })}>Remove last note</Button>
        </div>
        {value.kind === 'odd-melody' && <div className="flex flex-wrap items-center gap-3 text-sm">
          <label>Change note <select className={inputStyle} value={value.changedNote} onChange={(event) => onChange({ ...value, changedNote: Number(event.target.value) })}>
            {value.notes.map((_, index) => <option key={index} value={index}>{index + 1}</option>)}
          </select></label>
          <label>Different pitch <select className={inputStyle} value={value.changedStep} onChange={(event) => onChange({ ...value, changedStep: Number(event.target.value) })}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => <option key={step} value={step} disabled={step === value.notes[value.changedNote]}>{step}</option>)}
          </select></label>
        </div>}
        {value.kind === 'tuner' && <label className="flex flex-wrap items-center gap-2 text-sm">Starting pitch shift
          <select className={inputStyle} value={value.offset} onChange={(event) => onChange({ ...value, offset: Number(event.target.value) })}>
            {[-400, -300, -200, -100, 100, 200, 300, 400].map((cents) => <option key={cents} value={cents}>{Math.abs(cents / 100)} {Math.abs(cents) === 100 ? 'semitone' : 'semitones'} {cents > 0 ? 'high' : 'low'}</option>)}
          </select>
        </label>}
      </>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!validCustom(value)} onClick={() => void preview()}>Play {value.kind.startsWith('odd') ? 'matching version' : value.kind === 'tuner' ? 'shifted melody' : 'your music'}</Button>
        {value.kind.startsWith('odd') && <Button disabled={!validCustom(value)} onClick={() => void preview(true)}>Play different version</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-off">{error}</p>}
    </div>
  )
}
