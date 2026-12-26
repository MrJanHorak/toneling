import { Button } from './ui'

export const BPM_RANGE = { min: 30, max: 300 }

export function TempoDial({ value, onChange }: { value: number; onChange: (bpm: number) => void }) {
  const set = (bpm: number) => onChange(Math.min(BPM_RANGE.max, Math.max(BPM_RANGE.min, bpm)))
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-5xl font-bold">
        {value}
        <span className="text-lg font-medium text-muted"> BPM</span>
      </p>
      <div className="flex items-center gap-3">
        <Button aria-label="1 BPM slower" onClick={() => set(value - 1)}>−</Button>
        <input
          type="range"
          aria-label="Tempo in beats per minute"
          min={BPM_RANGE.min}
          max={BPM_RANGE.max}
          value={value}
          onChange={(e) => set(Number(e.target.value))}
          className="h-11 min-w-0 grow accent-tempo"
        />
        <Button aria-label="1 BPM faster" onClick={() => set(value + 1)}>+</Button>
      </div>
    </div>
  )
}
