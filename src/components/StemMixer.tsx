import { INSTRUMENTS, STEMS } from '../content/band'
import type { Band } from '../content/band'
import type { StemId } from '../types/track'
import { Tape, Toggle } from './ui'

const NAMES: Record<StemId, string> = { drums: 'Drums', bass: 'Bass', harmony: 'Harmony', melody: 'Melody' }

/** One strip per stem. Hidden ones show blank tape, revealed ones can be switched on and off. */
export function StemMixer({ band, revealed, off, playing, onToggle }: {
  band: Band
  /** How many stems are revealed, counted in STEMS order. */
  revealed: number
  off: ReadonlySet<StemId>
  playing: boolean
  onToggle: (stem: StemId, on: boolean) => void
}) {
  return (
    <ul aria-label="Mixer" className="flex flex-col gap-1 rounded-2xl bg-panel p-3">
      {STEMS.map((stem, i) => {
        const known = i < revealed
        const on = known && !off.has(stem)
        return (
          <li key={stem} className="flex min-h-14 items-center gap-3 rounded-lg px-2">
            <span
              aria-hidden="true"
              className={`size-2.5 shrink-0 rounded-full ${on && playing ? 'bg-(--accent)' : 'bg-raised ring-1 ring-line ring-inset'}`}
            />
            {known ? (
              <>
                <Tape className="w-28 shrink-0 text-center text-xl">{NAMES[stem]}</Tape>
                <span className="min-w-0 grow text-sm text-muted">
                  {stem === 'drums' ? 'Drum kit' : INSTRUMENTS[band[stem]].name}
                </span>
                <Toggle label="On" name={`${NAMES[stem]} on`} checked={on} onChange={(value) => onToggle(stem, value)} />
              </>
            ) : (
              <>
                <span className="w-28 shrink-0 rounded-sm bg-raised py-1 text-center font-tape text-xl leading-tight text-muted">?</span>
                <span className="text-sm text-muted">{NAMES[stem]} hidden</span>
              </>
            )}
          </li>
        )
      })}
    </ul>
  )
}
