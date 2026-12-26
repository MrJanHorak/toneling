import { useState } from 'react'
import { useSinging } from '../audio/useMicrophone'
import { SUNG_LIMIT, sungStep } from '../game/singing'
import type { SungNote } from '../game/singing'
import type { MusicalKey, Step } from '../game/theory'

/** Shows the note being sung and how true it is, and hands over every note that was held. */
export function SingMeter({ active, idleText, keyOf, choices, label, onNote }: {
  active: boolean
  /** Why it isn't listening right now. */
  idleText: string
  keyOf: MusicalKey
  choices: readonly Step[]
  label: (step: Step) => string
  onNote: (note: SungNote) => void
}) {
  const [octave, setOctave] = useState<number | null>(null)
  const [now, setNow] = useState<SungNote | null>(null)
  useSinging(active, {
    onPitch: (midi) => setNow(midi === null ? null : sungStep(midi, keyOf, choices, octave)),
    onNote: (midi) => {
      const note = sungStep(midi, keyOf, choices, octave)
      if (Math.abs(note.cents) > SUNG_LIMIT) return
      setOctave(note.octave)
      onNote(note)
    },
  })

  const between = now !== null && Math.abs(now.cents) > SUNG_LIMIT
  const place = now ? 50 + Math.max(-50, Math.min(50, now.cents / 2)) : 50
  return (
    <div aria-label="Singing" role="group" className="flex flex-col gap-2 rounded-2xl bg-panel p-4">
      <p className="flex justify-between gap-3 text-sm">
        <span className="font-semibold">
          {!active ? idleText : !now ? 'Sing the marked note and hold it' : between ? 'Not one of the notes below' : label(now.step)}
        </span>
        {now && !between && (
          <span className="text-muted">
            {Math.abs(now.cents) <= 10 ? 'in tune' : `${now.cents > 0 ? 'a bit high' : 'a bit low'}`}
          </span>
        )}
      </p>
      <div aria-hidden="true" className="relative h-4 rounded bg-desk">
        <span className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 rounded bg-raised" />
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-muted" />
        {now && !between && (
          <span
            className={`absolute inset-y-0 w-1.5 -translate-x-1/2 rounded ${Math.abs(now.cents) <= 10 ? 'bg-good' : 'bg-(--accent)'}`}
            style={{ left: `${place}%` }}
          />
        )}
      </div>
    </div>
  )
}
