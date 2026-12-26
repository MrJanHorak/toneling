/** Warmth as filled pips: 6 = right signature, 0 = opposite side of the wheel. */
export function Warmth({ steps, label }: { steps: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`h-3 w-4 rounded-[2px] ${i < 6 - steps ? 'bg-off' : 'bg-raised'}`} />
        ))}
      </span>
      {label}
    </span>
  )
}
