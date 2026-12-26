import { Button } from './ui'

export interface FaderMark {
  value: number
  label: string
  tone: 'missed' | 'answer'
}

/** Slides a pitch by ear. It shows no numbers, because the ears should do the work. */
export function PitchFader({ value, reach, nudge, marks, disabled, onChange }: {
  value: number
  reach: number
  nudge: number
  marks: readonly FaderMark[]
  disabled: boolean
  onChange: (cents: number) => void
}) {
  const set = (cents: number) => onChange(Math.min(reach, Math.max(-reach, cents)))
  // The cap's middle travels from half a cap in to half a cap before the end.
  const left = (cents: number) => `calc(1.5rem + (100% - 3rem) * ${(cents + reach) / (2 * reach)})`
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-panel p-4 sm:p-5">
      <div className="relative h-7" aria-hidden={marks.length === 0}>
        {marks.map((m) => (
          <span
            key={`${m.tone}${m.label}`}
            style={{ left: left(m.value) }}
            className={`absolute top-0 -translate-x-1/2 rounded px-1.5 text-sm font-semibold whitespace-nowrap ${
              m.tone === 'answer' ? 'bg-good text-ink' : 'bg-raised text-cream'
            }`}
          >
            {m.label}
          </span>
        ))}
      </div>
      <input
        type="range"
        className="fader"
        aria-label="Pitch of the melody"
        aria-valuetext={value === 0 ? 'where it started' : `${Math.abs(value)} cents ${value > 0 ? 'higher' : 'lower'}`}
        min={-reach}
        max={reach}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => set(Number(e.target.value))}
      />
      <div className="flex items-center justify-between gap-3">
        <Button disabled={disabled} aria-label="A touch lower" onClick={() => set(value - nudge)}>− lower</Button>
        <Button disabled={disabled} aria-label="A touch higher" onClick={() => set(value + nudge)}>higher +</Button>
      </div>
    </div>
  )
}
