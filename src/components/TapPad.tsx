import { useState } from 'react'
import { useTapInput } from './useTapInput'

export function TapPad({ active, idleLabel, onTap }: {
  active: boolean
  idleLabel: string
  onTap: (audioTime: number) => void
}) {
  // Restarting the animation by key shows every tap, even fast repeats.
  const [taps, setTaps] = useState(0)
  const onPointerDown = useTapInput(active, (time) => {
    setTaps((n) => n + 1)
    onTap(time)
  })
  return (
    <button
      type="button"
      aria-disabled={!active}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className="relative h-36 w-full touch-none overflow-hidden rounded-2xl bg-raised text-lg font-semibold ring-2 ring-line select-none ring-inset aria-disabled:cursor-default aria-disabled:text-muted not-aria-disabled:ring-(--accent)"
    >
      {active && taps > 0 && (
        <span key={taps} className="absolute inset-0 animate-[tap_0.18s_ease-out_forwards] bg-(--accent)" />
      )}
      <span className="relative">{active ? 'Tap here, or press Space' : idleLabel}</span>
    </button>
  )
}
