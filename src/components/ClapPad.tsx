import { useState } from 'react'
import { useClaps } from '../audio/useMicrophone'

/** Stands in for the tap pad while the microphone listens. Every clap it catches flashes. */
export function ClapPad({ active, idleLabel, onClap }: {
  active: boolean
  idleLabel: string
  onClap: (audioTime: number) => void
}) {
  const [claps, setClaps] = useState(0)
  useClaps(active, (time) => {
    setClaps((n) => n + 1)
    onClap(time)
  })
  return (
    <div
      className={`relative grid h-36 w-full place-items-center overflow-hidden rounded-2xl bg-raised text-lg font-semibold ring-2 ring-inset ${
        active ? 'ring-(--accent)' : 'text-muted ring-line'
      }`}
    >
      {active && claps > 0 && (
        <span key={claps} className="absolute inset-0 animate-[tap_0.18s_ease-out_forwards] bg-(--accent)" />
      )}
      <span className="relative">{active ? 'Clap! I’m listening' : idleLabel}</span>
    </div>
  )
}
