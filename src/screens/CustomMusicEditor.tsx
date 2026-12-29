import { FiveEditor } from '../components/FivePiano'
import { pitchPuzzle } from '../game/pitchFive'
import { usePlayer } from '../audio/usePlayer'
import { TapPattern } from './TapPattern'
import { useState } from 'react'
import { engine } from '../audio/engine'
import { oddScore, rhythmScore, sequenceScore } from '../audio/scores'
import { Button } from '../components/ui'
import { keyName } from '../game/theory'
import { MAX_NOTES, melodyKeys, customPrompt, validCustom, type CustomMusic } from '../game/customMusic'
import { MelodyStaffEditor, staffNames } from './MelodyStaffEditor'

export const starterMusic: Record<CustomMusic['kind'], CustomMusic> = {
  five: { kind: 'five', pitches: pitchPuzzle(0) },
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
  if (value.kind === 'five') return <FiveEditor notes={value.pitches} change={pitches => onChange({ kind: 'five', pitches })} />
  return <MusicEditor value={value} onChange={onChange} />
}

function MusicEditor({ value, onChange }: { value: Exclude<CustomMusic, { kind: 'five' }>; onChange: (value: CustomMusic) => void }) {
  const { play, playing, stop } = usePlayer<'preview'>()
  const scale = 'notes' in value ? value.scale ?? 0 : 0
  const names = staffNames(scale)
  const [error, setError] = useState('')

  async function preview(variant = false) {
    setError('')
    if (!validCustom(value)) return setError('Finish the music and choose a tempo from 60 to 160 BPM.')
    await engine.unlock()
    if (engine.getStatus() !== 'ready') return setError('Sound could not start. Try turning sound on first.')
    const prompt = customPrompt(value, 'preview')
    engine.stop()
    if ('custom' in prompt) {
      if (prompt.custom === 'five') return
      if (prompt.custom === 'tempo') play('preview', rhythmScore(prompt.rhythm, { withPattern: true }))
      else play('preview', sequenceScore(prompt.melody), prompt.custom === 'tuner' ? { detune: prompt.offset } : undefined)
    } else if (prompt.skill === 'rhythm') play('preview', rhythmScore(prompt, { withPattern: true }))
    else if (prompt.skill === 'sequence') play('preview', sequenceScore(prompt))
    else play('preview', oddScore(prompt, variant ? prompt.odd : (prompt.odd + 1) % 5))
  }

  const setBeat = (beat: number, slot: number) => {
    if (!('beats' in value)) return
    const beats = value.beats.with(beat, value.beats[beat]! ^ (1 << slot))
    if (!(beats[0]! & 1)) return
    onChange({ ...value, beats })
  }

  return (
    <div className="col-span-2 flex min-w-0 flex-col gap-3 rounded-xl bg-desk p-3 sm:col-span-4">
      <label className="flex items-center gap-3 text-sm">Tempo
        <input className={`${inputStyle} w-24`} type="number" min="60" max="160" value={value.bpm}
          onChange={(event) => onChange({ ...value, bpm: Number(event.target.value) } as CustomMusic)} />
        BPM
      </label>
      {'beats' in value ? <>
        <p className="text-sm text-muted">Each group is one beat in 4/4. Toggle sixteenth notes or clear an entire beat for a rest. Beat one starts with a hit.</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => {
            if (value.beats.length === 4) onChange({ ...value, beats: [...value.beats, 0, 0, 0, 0] })
            else if (window.confirm('Remove beats 5–8 and their hits?')) {
              const beats = value.beats.slice(0, 4)
              onChange(value.kind === 'odd-rhythm' ? { ...value, beats, changedBeat: Math.min(value.changedBeat, 3) } : { ...value, beats })
            }
          }}>{value.beats.length === 4 ? 'Add second measure' : 'Remove second measure'}</Button>
        </div>
        <TapPattern key={value.kind + value.bpm + '-' + value.beats.length} bpm={value.bpm} count={value.beats.length}
          apply={beats => onChange({ ...value, beats })} />
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {value.beats.map((mask, beat) => <div key={beat} role="group" aria-label={`Beat ${beat + 1}`} className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((slot) => <button key={slot} type="button" aria-label={`Beat ${beat + 1}, slot ${slot + 1}`}
              disabled={beat === 0 && slot === 0} aria-pressed={Boolean(mask & (1 << slot))} onClick={() => setBeat(beat, slot)}
              className="min-h-11 rounded-md bg-raised aria-pressed:bg-rhythm aria-pressed:text-ink">{slot === 0 ? beat + 1 : '·'}</button>)}
          </div>)}
        </div>
        {value.kind === 'odd-rhythm' && <div className="flex flex-wrap items-center gap-3 text-sm">
          <label>Change beat <select className={inputStyle} value={value.changedBeat} onChange={(event) => onChange({ ...value, changedBeat: Number(event.target.value) })}>
            {value.beats.map((_, beat) => <option key={beat} value={beat}>{beat + 1}</option>)}
          </select></label>
          <div role="group" aria-label={`Different hits for beat ${value.changedBeat + 1}`} className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((slot) => <button key={slot} type="button" aria-label={`Different beat, slot ${slot + 1}`}
              aria-pressed={Boolean(value.changedMask & (1 << slot))}
              onClick={() => onChange({ ...value, changedMask: value.changedMask ^ (1 << slot) })}
              className="min-h-11 min-w-11 rounded-md bg-raised aria-pressed:bg-odd aria-pressed:text-ink">{slot + 1}</button>)}
          </div>
        </div>}
      </> : <>
        <label className="flex flex-wrap items-center gap-2 text-sm">Key
          <select className={inputStyle} value={scale} onChange={event => onChange({ ...value, scale: Number(event.target.value) })}>
            {melodyKeys.map((key, i) => <option key={i} value={i}>{keyName(key)}</option>)}
          </select>
        </label>
        <p className="text-sm text-muted">Changing key moves the whole melody. Add a rest after any note except the last. When playing or singing back, enter only the notes.</p>
        <MelodyStaffEditor scale={scale} rests={value.rests} onRest={rests => onChange({ ...value, rests })} notes={value.notes} lengths={value.lengths}
          onChange={(notes, lengths) => onChange({ ...value, notes, lengths })} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={value.notes.length >= MAX_NOTES} onClick={() => onChange({ ...value, notes: [...value.notes, 1], lengths: [...value.lengths, 1], rests: value.rests && [...value.rests, 0] })}>Add note</Button>
          <Button disabled={value.notes.length <= 4} onClick={() => onChange({ ...value, notes: value.notes.slice(0, -1), lengths: value.lengths.slice(0, -1), rests: value.rests?.slice(0, -1) })}>Remove last note</Button>
        </div>
        {value.kind === 'odd-melody' && <div className="flex flex-wrap items-center gap-3 text-sm">
          <label>Change note <select className={inputStyle} value={value.changedNote} onChange={(event) => onChange({ ...value, changedNote: Number(event.target.value) })}>
            {value.notes.map((note, index) => <option key={index} value={index}>{index + 1} ({names[note - 1]})</option>)}
          </select></label>
          <label>Different pitch <select className={inputStyle} value={value.changedStep} onChange={(event) => onChange({ ...value, changedStep: Number(event.target.value) })}>
            {names.map((name, index) => <option key={name} value={index + 1} disabled={index + 1 === value.notes[value.changedNote]}>{name}</option>)}
          </select></label>
        </div>}
        {value.kind === 'tuner' && <label className="flex flex-wrap items-center gap-2 text-sm">Starting pitch shift
          <select className={inputStyle} value={value.offset} onChange={(event) => onChange({ ...value, offset: Number(event.target.value) })}>
            {[-400, -300, -200, -100, 100, 200, 300, 400].map((cents) => <option key={cents} value={cents}>{Math.abs(cents / 100)} {Math.abs(cents) === 100 ? 'semitone' : 'semitones'} {cents > 0 ? 'high' : 'low'}</option>)}
          </select>
        </label>}
      </>}
      <div className="flex flex-wrap gap-2">
        {playing && <Button variant="primary" onClick={stop}>Stop preview</Button>}
        <Button disabled={!validCustom(value)} onClick={() => void preview()}>Play {value.kind.startsWith('odd') ? 'matching version' : value.kind === 'tuner' ? 'shifted melody' : 'your music'}</Button>
        {value.kind.startsWith('odd') && <Button disabled={!validCustom(value)} onClick={() => void preview(true)}>Play different version</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-off">{error}</p>}
    </div>
  )
}
