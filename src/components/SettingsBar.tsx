import { useState } from 'react';
import { engine } from '../audio/engine';
import { GuideDialog } from './GuideDialog';
import type { SyllableSystem } from '../game/rhythm';
import type { PitchLabelSystem } from '../game/theory';
import { updateSettings, useSave } from '../state/store';

const SYLLABLES: { value: SyllableSystem; label: string }[] = [
  { value: 'takadimi', label: 'Takadimi' },
  { value: 'counting', label: '1-e-&-a' },
  { value: 'gordon', label: 'Gordon (du-de)' },
  { value: 'off', label: 'Off' },
];
const PITCH_LABELS: { value: PitchLabelSystem; label: string }[] = [
  { value: 'solfege', label: 'Movable-do solfege' },
  { value: 'degrees', label: 'Scale degrees 1-7' },
  { value: 'names', label: 'Note names' },
];

const field = 'flex min-w-0 flex-col gap-1 text-xs font-medium text-muted';
const control =
  'min-h-11 w-full min-w-0 truncate rounded-lg bg-raised px-3 text-left text-sm font-medium text-cream ring-1 ring-inset ring-line hover:bg-line';

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className={field}>
      {label}
      <select
        className={control}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SettingsBar({
  soundReady,
  onCalibrate,
}: {
  soundReady: boolean;
  onCalibrate: () => void;
}) {
  const { settings, latencyMs } = useSave();
  const [volume, setVolume] = useState(() =>
    Math.round(engine.getVolume() * 100),
  );
  return (
    <GuideDialog
      title='Practice settings'
      className='grid size-11 shrink-0 place-items-center rounded-full text-tape hover:bg-raised'
      trigger={
        <svg
          aria-hidden='true'
          width='24'
          height='24'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinejoin='round'
        >
          <path d='M10 2h4l.5 2.4 1.1.5 2.1-1.3 2.7 2.7-1.3 2.1.5 1.1L22 10v4l-2.4.5-.5 1.1 1.3 2.1-2.7 2.7-2.1-1.3-1.1.5L14 22h-4l-.5-2.4-1.1-.5-2.1 1.3-2.7-2.7 1.3-2.1-.5-1.1L2 14v-4l2.4-.5.5-1.1-1.3-2.1 2.7-2.7 2.1 1.3 1.1-.5Z' />
          <circle cx='12' cy='12' r='3.5' />
        </svg>
      }
    >
      <div className='grid gap-4'>
        <Select
          label='Rhythm syllables'
          value={settings.syllables}
          options={SYLLABLES}
          onChange={(syllables) => updateSettings({ syllables })}
        />
        <Select
          label='Pitch labels'
          value={settings.pitchLabels}
          options={PITCH_LABELS}
          onChange={(pitchLabels) => updateSettings({ pitchLabels })}
        />
        <label className={field}>
          <span className='flex items-center justify-between'>
            <span>Output volume</span>
            <span className='text-cream'>{volume}%</span>
          </span>
          <input
            type='range'
            min={0}
            max={150}
            step={5}
            value={volume}
            onChange={(e) => {
              const pct = Number(e.target.value);
              setVolume(pct);
              engine.setVolume(pct / 100);
            }}
            className='min-h-11 w-full accent-key'
          />
          {volume > 100 && (
            <span className='text-xs text-muted'>
              Boosted above 100% — a limiter helps soften sudden peaks.
            </span>
          )}
        </label>
        <div className='flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4'>
          <span>
            Tap latency{latencyMs !== null && ' · ' + latencyMs + ' ms'}
          </span>
          <button
            type='button'
            className='min-h-11 rounded-lg bg-key px-4 font-semibold text-ink disabled:opacity-50'
            disabled={!soundReady}
            onClick={(e) => {
              e.currentTarget.closest('dialog')?.close();
              onCalibrate();
            }}
          >
            Calibrate
          </button>
          {!soundReady && (
            <p className='text-sm text-muted'>
              Turn sound on from Home to calibrate your taps.
            </p>
          )}
        </div>
      </div>
    </GuideDialog>
  );
}
