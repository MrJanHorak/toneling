export interface Slot {
  /** Label inside the slot, or null while empty. */
  text: string | null
  /** Vertical place 0 (low) to 1 (high), so the answer draws the melody's shape. */
  height: number | null
  /** Shown under the slot after a check. */
  feedback?: { tone: 'right' | 'wrong'; text: string }
  strong?: boolean
}

/** The melody as a row of slots. Slots double as buttons, to go back and change one. */
export function NoteSlots({ slots, cursor, playing, itemName, onPick }: {
  slots: readonly Slot[]
  /** Slot the next answer fills, or null when locked. */
  cursor: number | null
  playing: number | null
  itemName: string
  onPick: (index: number) => void
}) {
  return (
    <ol className="flex flex-wrap justify-center gap-1.5 rounded-2xl bg-panel p-3 sm:gap-3 sm:p-5">
      {slots.map((slot, i) => (
        <li key={i} className="flex min-w-11 max-w-24 flex-1 basis-0 flex-col items-center gap-2">
          <button
            type="button"
            disabled={cursor === null}
            aria-label={`${itemName} ${i + 1}: ${slot.text ?? 'empty'}${slot.feedback ? `, ${slot.feedback.text}` : ''}`}
            aria-current={cursor === i}
            onClick={() => onPick(i)}
            className={`relative h-36 w-full rounded-lg ring-inset aria-current:ring-2 aria-current:ring-(--accent) ${
              playing === i ? 'bg-line' : 'bg-desk'
            }`}
          >
            <span
              className={`absolute inset-x-1 grid h-9 place-items-center rounded-md text-sm font-bold sm:text-base ${
                slot.text === null
                  ? 'text-muted'
                  : slot.feedback
                    ? slot.feedback.tone === 'right' ? 'bg-good text-ink' : 'bg-off text-ink'
                    : 'bg-(--accent) text-ink'
              }`}
              style={{ bottom: `calc(${(slot.height ?? 0.5) * 100}% - ${(slot.height ?? 0.5) * 2.25}rem)` }}
            >
              {slot.text ?? '?'}
            </span>
          </button>
          <span className="min-h-5 text-center text-xs leading-tight font-medium text-muted">
            {slot.feedback?.text ?? (slot.strong ? 'strong' : '')}
          </span>
        </li>
      ))}
    </ol>
  )
}
