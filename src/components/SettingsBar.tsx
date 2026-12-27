import type { SyllableSystem } from '../game/rhythm'
import type { PitchLabelSystem } from '../game/theory'
import { updateSettings, useSave } from '../state/store'

const SYLLABLES: { value: SyllableSystem; label: string }[] = [
  { value: 'takadimi', label: 'Takadimi' },
  { value: 'counting', label: '1-e-&-a' },
  { value: 'gordon', label: 'Gordon (du-de)' },
  { value: 'off', label: 'Off' },
]
const PITCH_LABELS: { value: PitchLabelSystem; label: string }[] = [
  { value: 'solfege', label: 'Movable-do solfege' },
  { value: 'degrees', label: 'Scale degrees 1-7' },
  { value: 'names', label: 'Note names' },
]

const field = 'flex min-w-0 flex-col gap-1 text-xs font-medium text-muted'
const control =
  'min-h-11 w-full min-w-0 truncate rounded-lg bg-raised px-3 text-left text-sm font-medium text-cream ring-1 ring-inset ring-line hover:bg-line'

function Select<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <label className={field}>
      {label}
      <select className={control} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  )
}

export function SettingsBar({ onCalibrate }: { onCalibrate: () => void }) {
  const { settings, latencyMs } = useSave()
  return (
    <div role="group" aria-label="Practice settings" className="grid grid-cols-2 gap-2.5 rounded-xl bg-panel px-3 py-2 min-[480px]:grid-cols-[1fr_1.15fr_auto] lg:shrink-0">
      <Select
        label="Rhythm syllables"
        value={settings.syllables}
        options={SYLLABLES}
        onChange={(syllables) => updateSettings({ syllables })}
      />
      <Select
        label="Pitch labels"
        value={settings.pitchLabels}
        options={PITCH_LABELS}
        onChange={(pitchLabels) => updateSettings({ pitchLabels })}
      />
      <div className={field}>
        Tap latency
        <button type="button" className={control} onClick={onCalibrate}>
          {latencyMs === null ? 'Calibrate' : `${latencyMs} ms`}
        </button>
      </div>
    </div>
  )
}
