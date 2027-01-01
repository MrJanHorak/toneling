import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

interface Choice {
  value: string
  label: string
  hint?: string
  art?: ReactNode
  locked?: boolean
}

function Picture({ art, locked }: { art?: ReactNode; locked?: boolean }) {
  return <span aria-hidden="true" className={'grid size-9 shrink-0 place-items-center [&>svg]:size-full ' + (locked ? 'opacity-45 grayscale' : '')}>
    {art ?? <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted">
      <circle cx="18" cy="18" r="11" strokeDasharray="3 2" /><path d="M10 26 26 10" />
    </svg>}
  </span>
}

// Keep focus on the trigger while exploring. Only a confirmed choice updates progress.
export function PictureSelect({ label, value, options, onChange }: {
  label: string; value: string; options: Choice[]; onChange: (value: string) => void
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const current = options.findIndex(option => option.value === value)
  const choice = options[current]!
  const [active, setActive] = useState<number | null>(null)
  const [above, setAbove] = useState(false)
  const open = active !== null
  function show(index: number) {
    const rect = root.current!.getBoundingClientRect()
    setAbove(innerHeight - rect.bottom < Math.min(300, options.length * 56 + 16) && rect.top > innerHeight - rect.bottom)
    setActive(index)
  }
  function choose(index: number) {
    const option = options[index]
    if (!option || option.locked) return
    setActive(null)
    if (option.value !== value) onChange(option.value)
  }
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  useEffect(() => {
    if (active !== null) document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [id, active])

  return <div ref={root} className="relative grid min-w-0 content-start gap-1">
    <span id={id} className="text-sm text-muted">{label}</span>
    <button type="button" role="combobox" aria-labelledby={id} aria-expanded={open}
      aria-controls={id + '-list'} aria-activedescendant={open ? id + '-' + active : undefined}
      className="flex min-h-13 w-full items-center gap-2 rounded-xl border border-line bg-raised px-2 py-1 text-left hover:border-muted aria-expanded:border-sequence"
      onBlur={() => setActive(null)} onClick={event => {
        // Some touch browsers don't focus a tapped button.
        event.currentTarget.focus({ preventScroll: true })
        if (open) setActive(null)
        else show(current)
      }}
      onKeyDown={event => {
        const key = event.key
        if (key === 'Escape' && open) { event.preventDefault(); setActive(null); return }
        if (key === 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return
        if (key === 'Enter' || key === ' ') {
          event.preventDefault()
          if (open) choose(active)
          else show(current)
          return
        }
        let next = active ?? current
        if (key === 'Home') next = 0
        else if (key === 'End') next = options.length - 1
        else if (key === 'ArrowDown' || key === 'ArrowUp') {
          if (open) next = Math.max(0, Math.min(options.length - 1, next + (key === 'ArrowDown' ? 1 : -1)))
        } else if (key.length === 1) {
          const start = next
          do {
            next = (next + 1) % options.length
            if (options[next]!.label.toLowerCase().startsWith(key.toLowerCase())) break
          } while (next !== start)
        } else return
        event.preventDefault()
        if (open) setActive(next)
        else show(next)
      }}>
      <Picture art={choice.art} />
      <span className="grow wrap-anywhere">{choice.label}</span>
      <svg aria-hidden="true" viewBox="0 0 16 16" className={'size-4 shrink-0 ' + (open ? 'rotate-180' : '')}>
        <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
    <ul id={id + '-list'} role="listbox" aria-labelledby={id} hidden={!open}
      className={'absolute z-30 max-h-[min(18rem,42dvh)] w-full overflow-y-auto overscroll-contain rounded-xl border border-line bg-panel p-1 shadow-xl ' +
        (above ? 'bottom-[calc(100%+4px)]' : 'top-[calc(100%+4px)]')}>
      {open && options.map((option, i) => <li key={option.value} id={id + '-' + i} role="option"
        aria-selected={i === current} aria-disabled={!!option.locked}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(i)}
        className={'flex min-h-13 items-center gap-2 rounded-lg px-2 py-1 text-sm ' +
          (option.locked ? 'text-muted ' : 'cursor-pointer hover:bg-raised ') +
          (active === i ? 'bg-raised ring-1 ring-inset ring-sequence' : '')}>
        <Picture art={option.art} locked={option.locked} />
        <span className="grow wrap-anywhere">
          {option.label}
          {option.hint && <span className="ml-1.5 text-xs text-muted">{option.hint}</span>}
        </span>
        {option.locked ? <svg aria-label="Locked" role="img" viewBox="0 0 16 16" className="size-4 shrink-0" stroke="currentColor" fill="none" strokeWidth="1.6">
          <rect x="3" y="7" width="10" height="8" rx="2" /><path d="M5 7V5a3 3 0 0 1 6 0v2" />
        </svg> : i === current && <span aria-hidden="true" className="text-lg text-sequence">&#10003;</span>}
      </li>)}
    </ul>
  </div>
}
