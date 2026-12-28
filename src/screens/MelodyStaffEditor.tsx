import { useState } from 'react'

const NAMES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] as const
const LENGTHS = [{ value: 0.5, name: 'Eighth note (½ beat)' }, { value: 1, name: 'Quarter note (1 beat)' }, { value: 2, name: 'Half note (2 beats)' }]
const staffY = (step: number) => 112 - (step - 1) * 6
/** Snap a pointer position to one of the eight C-major staff positions. */
export const staffStepAtY = (y: number) => Math.max(1, Math.min(8, Math.round((112 - y) / 6) + 1))

export function MelodyStaffEditor({ notes, lengths, onChange }: {
  notes: number[]
  lengths: number[]
  onChange: (notes: number[], lengths: number[]) => void
}) {
  const [selected, setSelected] = useState(0)
  const current = Math.min(selected, notes.length - 1)
  const x = (index: number) => 82 + index * 57

  function setPitch(index: number, step: number) {
    setSelected(index)
    onChange(notes.with(index, step), lengths)
  }

  return <div className="flex flex-col gap-3">
    <p className="text-sm text-muted">Treble clef, C major. Tap a staff position to place a note, then choose its length. Four to eight notes.</p>
    <div className="max-w-full overflow-x-auto rounded-xl bg-panel p-2">
      <svg viewBox="0 0 570 142" className="h-auto min-w-[540px] w-full" role="img" aria-label={`Melody on treble staff: ${notes.map((note, i) => `${NAMES[note - 1]}, ${lengths[i]} beats`).join('; ')}`}>
        <rect x="0" y="0" width="570" height="142" fill="transparent" />
        {[52, 64, 76, 88, 100].map((y) => <line key={y} x1="38" x2="548" y1={y} y2={y} stroke="#9ba7a9" strokeWidth="1.3" />)}
        <text x="43" y="101" fill="#f4e8c8" fontSize="53" fontFamily="serif">𝄞</text>
        {notes.map((step, index) => {
          const cx = x(index), cy = staffY(step), length = lengths[index]
          return <g key={index}>
            {current === index && <rect x={cx - 25} y="57" width="50" height="65" rx="9" fill="#f2c46b" opacity="0.14" />}
            {step === 1 && <line x1={cx - 16} x2={cx + 16} y1="112" y2="112" stroke="#f4e8c8" strokeWidth="1.4" />}
            <ellipse cx={cx} cy={cy} rx="8" ry="5.5" transform={`rotate(-18 ${cx} ${cy})`}
              fill={length === 2 ? '#1e272a' : '#f4e8c8'} stroke="#f4e8c8" strokeWidth="2" />
            <line x1={cx + 7} x2={cx + 7} y1={cy - 2} y2={cy - 32} stroke="#f4e8c8" strokeWidth="2" />
            {length === 0.5 && <path d={`M ${cx + 7} ${cy - 32} Q ${cx + 26} ${cy - 20}, ${cx + 13} ${cy - 9}`} fill="none" stroke="#f4e8c8" strokeWidth="2" />}
            <text x={cx} y="137" textAnchor="middle" fill="#b8c4c6" fontSize="12">{NAMES[step - 1]}</text>
            <rect x={cx - 25} y="56" width="50" height="66" fill="transparent" className="cursor-crosshair"
              onPointerDown={(event) => {
                const svg = event.currentTarget.ownerSVGElement!
                const rect = svg.getBoundingClientRect()
                setPitch(index, staffStepAtY((event.clientY - rect.top) * 142 / rect.height))
              }} />
          </g>
        })}
      </svg>
    </div>
    <div role="group" aria-label="Select a note" className="flex flex-wrap gap-2">
      {notes.map((step, index) => <button key={index} type="button" onClick={() => setSelected(index)}
        aria-pressed={current === index} aria-label={`Edit note ${index + 1}, ${NAMES[step - 1]}, ${lengths[index]} beats`}
        className="min-h-11 rounded-lg border border-line bg-raised px-3 text-sm text-cream aria-pressed:border-cream aria-pressed:bg-key aria-pressed:text-ink">
        {index + 1}: {NAMES[step - 1]}
      </button>)}
    </div>
    <div className="flex flex-wrap gap-3 text-sm">
      <label className="flex flex-col gap-1">Selected pitch
        <select className="min-h-11 rounded-lg bg-raised px-3 text-cream ring-1 ring-line ring-inset" value={notes[current]}
          onChange={(event) => setPitch(current, Number(event.target.value))}>
          {NAMES.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">Selected length
        <select className="min-h-11 rounded-lg bg-raised px-3 text-cream ring-1 ring-line ring-inset" value={lengths[current]}
          onChange={(event) => onChange(notes, lengths.with(current, Number(event.target.value)))}>
          {LENGTHS.map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
    </div>
  </div>
}
