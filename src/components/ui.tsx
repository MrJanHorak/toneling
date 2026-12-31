import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import type { Skill } from '../game/prompts'

/** Sets --accent, which every control below picks up. */
export const accent = (skill: Skill | 'tempo') =>
  ({ '--accent': `var(--color-${skill})` }) as CSSProperties

const VARIANTS = {
  primary:
    'bg-(--accent,var(--color-key)) text-ink hover:brightness-110 active:brightness-95 disabled:bg-raised disabled:text-muted',
  secondary:
    'bg-raised text-cream ring-1 ring-inset ring-line hover:bg-line active:bg-raised disabled:text-muted disabled:hover:bg-raised',
  quiet: 'text-cream underline decoration-line underline-offset-4 hover:decoration-cream',
}

export function Button({
  variant = 'secondary', className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition-[filter,background-color] disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** A strip of console tape with marker handwriting: the label style of the whole app. */
export function Tape({ children, className = '', as: Tag = 'span' }: {
  children: ReactNode
  className?: string
  as?: 'span' | 'h1' | 'h2' | 'h3'
}) {
  return (
    <Tag
      className={`inline-block -rotate-1 bg-tape px-4 py-1 font-tape leading-tight text-ink [clip-path:polygon(0_6%,1.5%_0,99%_3%,100%_40%,98.6%_62%,100%_96%,2%_100%,0.4%_70%,1.4%_42%)] ${className}`}
    >
      {children}
    </Tag>
  )
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-panel p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="min-h-10 grow rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:text-cream aria-pressed:bg-raised aria-pressed:text-cream aria-pressed:shadow-[inset_0_-3px_0_var(--accent,var(--color-key))]"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ label, name, checked, onChange, disabled }: {
  label: string
  /** Accessible name, where the visible label needs its surroundings to make sense. */
  name?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={name}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium disabled:text-muted"
    >
      <span className="flex h-6 w-10 items-center rounded-full bg-raised p-0.5 ring-1 ring-inset ring-line group-aria-checked:bg-(--accent,var(--color-key))">
        <span className="size-5 rounded-full bg-muted transition-transform group-aria-checked:translate-x-4 group-aria-checked:bg-ink" />
      </span>
      {label}
    </button>
  )
}

/** LED level meter, 0..1. `null` shows an unlit meter. */
export function Meter({ value, label }: { value: number | null; label: string }) {
  const segments = 20
  const lit = value === null ? 0 : Math.round(value * segments)
  return (
    <div role="img" aria-label={label} className="flex h-3 gap-0.5">
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={`grow rounded-[2px] ${i < lit ? 'bg-(--accent)' : 'bg-raised'}`} />
      ))}
    </div>
  )
}

export const formatPoints = (n: number) => n.toLocaleString('en-US')

export const field = 'min-h-11 w-full min-w-0 rounded-lg bg-raised px-3 text-base text-cream ring-1 ring-line ring-inset'
