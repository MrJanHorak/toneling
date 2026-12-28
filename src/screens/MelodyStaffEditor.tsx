import { useState } from 'react'
import { MAX_NOTES, melodyKeys } from '../game/customMusic'
import { keyName, noteName, stepToMidi } from '../game/theory'

const letters = 'CDEFGAB'
export function staffNames(scale: number) {
  const key = melodyKeys[scale]!
  return Array.from({ length: 8 }, (_, i) => {
    const name = noteName(i + 1, key)
    const natural = stepToMidi(i + 1, key) - (name.includes('♯') ? 1 : name.includes('♭') ? -1 : 0)
    return name + (Math.floor(natural / 12) - 1)
  })
}

const LENGTHS = [
  { value: 0.5, name: 'Eighth (½ beat)' }, { value: 1, name: 'Quarter (1 beat)' },
  { value: 1.5, name: 'Dotted quarter (1½ beats)' }, { value: 2, name: 'Half (2 beats)' },
  { value: 3, name: 'Dotted half (3 beats)' },
]
const staffY = (step: number) => 112 - (step - 1) * 6
/** Snap a pointer position to one of the eight C-major staff positions. */
export const staffStepAtY = (y: number) => Math.max(1, Math.min(8, Math.round((112 - y) / 6) + 1))

export function MelodyStaffEditor({ notes, lengths, onChange, scale, rests, onRest }: {
  scale: number
  rests?: number[]
  onRest: (rests: number[]) => void
  notes: number[]
  lengths: number[]
  onChange: (notes: number[], lengths: number[]) => void
}) {
  const [selected, setSelected] = useState(0)
  const current = Math.min(selected, notes.length - 1)
  const names = staffNames(scale)
  const tonic = names[0]!
  const shift = letters.indexOf(tonic[0]!) + 7 * (Number(tonic.at(-1)) - 4)
  const x = (index: number) => 98 + index * 76
  const width = Math.max(460, x(notes.length - 1) + 50)
  const gaps = rests ?? Array<number>(notes.length - 1).fill(0)

  function setPitch(index: number, step: number) {
    setSelected(index)
    onChange(notes.with(index, step), lengths)
  }

  return <div className="flex flex-col gap-3">
    <p className="text-sm text-muted">Treble clef, {keyName(melodyKeys[scale]!)}. Tap a pitch or choose a numbered note to edit. Use 4–{MAX_NOTES} notes. Rests are shown in beats between notes.</p>
    <div className="max-w-full overflow-x-auto rounded-xl bg-panel p-2">
      <svg viewBox={`0 0 ${width} 170`} style={{ minWidth: width }} className="h-auto w-full" role="img" aria-label={`Melody on treble staff: ${notes.map((note, i) => `${names[note - 1]}, ${lengths[i]} beats`).join('; ')}`}>
        <rect x="0" y="0" width={width} height="170" fill="transparent" />
        {[52, 64, 76, 88, 100].map((y) => <line key={y} x1="38" x2={width - 16} y1={y} y2={y} stroke="#9ba7a9" strokeWidth="1.3" />)}
        <text x="43" y="101" fill="#f4e8c8" fontSize="53" fontFamily="serif">𝄞</text>
        {notes.map((step, index) => {
          const cx = x(index), cy = staffY(step + shift), length = lengths[index]!, rest = gaps[index]
          return <g key={index}>
            {current === index && <rect x={cx - 25} y="32" width="50" height="106" rx="9" fill="#f2c46b" opacity="0.14" />}
            {[40, 112, 124, 136].filter(y => y < 52 ? cy <= y : cy >= y).map(y =>
              <line key={y} x1={cx - 16} x2={cx + 16} y1={y} y2={y} stroke="#f4e8c8" strokeWidth="1.4" />)}
            <text x={cx - 24} y={cy + 5} fill="#f4e8c8" fontSize="17">{names[step - 1]!.slice(1, -1)}</text>
            {(length === 1.5 || length === 3) && <circle cx={cx + 15} cy={cy - 3} r="2.5" fill="#f4e8c8" />}
            {!!rest && <text x={cx + 38} y="151" textAnchor="middle" fill="#f2c46b" fontSize="11">+{rest}</text>}
            <ellipse cx={cx} cy={cy} rx="8" ry="5.5" transform={`rotate(-18 ${cx} ${cy})`}
              fill={length >= 2 ? '#1e272a' : '#f4e8c8'} stroke="#f4e8c8" strokeWidth="2" />
            <line x1={cx + 7} x2={cx + 7} y1={cy - 2} y2={cy - 32} stroke="#f4e8c8" strokeWidth="2" />
            {length === 0.5 && <path d={`M ${cx + 7} ${cy - 32} Q ${cx + 26} ${cy - 20}, ${cx + 13} ${cy - 9}`} fill="none" stroke="#f4e8c8" strokeWidth="2" />}
            <text x={cx} y="164" textAnchor="middle" fill="#b8c4c6" fontSize="12">{names[step - 1]}</text>
            <rect x={cx - 25} y="32" width="50" height="108" fill="transparent" className="cursor-crosshair"
              onPointerDown={(event) => {
                const svg = event.currentTarget.ownerSVGElement!
                const rect = svg.getBoundingClientRect()
                setPitch(index, staffStepAtY((event.clientY - rect.top) * 170 / rect.height + shift * 6))
              }} />
          </g>
        })}
      </svg>
    </div>
    <div role="group" aria-label="Select a note" className="flex flex-wrap gap-2">
      {notes.map((step, index) => <button key={index} type="button" onClick={() => setSelected(index)}
        aria-pressed={current === index} aria-label={`Edit note ${index + 1}, ${names[step - 1]}, ${lengths[index]} beats, rest ${gaps[index] ?? 0} beats`}
        className="min-h-11 rounded-lg border border-line bg-raised px-3 text-sm text-cream aria-pressed:border-cream aria-pressed:bg-key aria-pressed:text-ink">
        {index + 1}: {names[step - 1]}{gaps[index] ? ` +${gaps[index]}` : null}
      </button>)}
    </div>
    <div className="flex flex-wrap gap-3 text-sm">
      <label className="flex flex-col gap-1">Selected pitch
        <select className="min-h-11 rounded-lg bg-raised px-3 text-cream ring-1 ring-line ring-inset" value={notes[current]}
          onChange={(event) => setPitch(current, Number(event.target.value))}>
          {names.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">Selected length
        <select className="min-h-11 rounded-lg bg-raised px-3 text-cream ring-1 ring-line ring-inset" value={lengths[current]}
          onChange={(event) => onChange(notes, lengths.with(current, Number(event.target.value)))}>
          {LENGTHS.map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      {current < notes.length - 1 && <label className="flex flex-col gap-1">Rest after note
        <select className="min-h-11 rounded-lg bg-raised px-3 text-cream" value={gaps[current]}
          onChange={event => onRest(gaps.with(current, Number(event.target.value)))}>
          {[0, 0.5, 1, 2].map(n => <option key={n} value={n}>{n ? n + (n === 1 ? ' beat' : ' beats') : 'None'}</option>)}
        </select>
      </label>}
    </div>
  </div>
}
