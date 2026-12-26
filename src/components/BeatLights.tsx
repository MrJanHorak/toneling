/** Count-in and pattern beats as lamps. `current` is the marker index: negative = count-in. */
export function BeatLights({ countIn, beats, beatsPerBar, current, label = 'Pattern' }: {
  countIn: number
  beats: number
  beatsPerBar: number
  current: number | null
  label?: string
}) {
  const lamp = (index: number, text: string) => (
    <span
      key={index}
      className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${
        index === current ? 'bg-(--accent) text-ink' : 'bg-raised text-muted'
      } ${index > 0 && index % beatsPerBar === 0 ? 'ml-3' : ''}`}
    >
      {text}
    </span>
  )
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
      <div className="flex items-center gap-1.5">
        <span className="mr-1 text-sm text-muted">Count-in</span>
        {Array.from({ length: countIn }, (_, i) => lamp(i - countIn, `${i + 1}`))}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="mr-1 text-sm text-muted">{label}</span>
        {Array.from({ length: beats }, (_, i) => lamp(i, `${(i % beatsPerBar) + 1}`))}
      </div>
    </div>
  )
}
