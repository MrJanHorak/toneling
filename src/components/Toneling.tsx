import { useContext, type ReactNode } from 'react'
import { accessories, Outfit } from './Accessories'
import { selected, pieces, type Look } from '../state/wardrobe'

export type Mood = 'asleep' | 'ready' | 'listening' | 'thinking' | 'happy' | 'encouraging'

const MOUTHS: Record<Mood, string> = {
  asleep: 'M44 79q4 2 8 0',
  ready: 'M40 77q8 8 17 0',
  listening: 'M45 78a4 4.500 0 1 0 8 0a4 4.500 0 1 0 -8 0',
  thinking: 'M42 80q7 -4 14 -1',
  happy: 'M37 75q11 16 23 -2q-11 4 -23 2',
  encouraging: 'M41 78q7 5 15 0',
}

/** The guide: a notehead with a stem for an antenna. Bobs its flag while music plays. */
export function Toneling({ mood, className = '' }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 110 120" className={className} role="img" aria-label="Toneling">
      <NoteHead mood={mood} />
    </svg>
  )
}

export function NoteHead({ mood, fallback = 'classic' }: { mood: Mood; fallback?: Look }) {
  const look = useContext(Outfit)
  const worn = pieces(look === 'classic' ? fallback : look)
  const closed = mood === 'asleep' || mood === 'happy'
  const gaze = mood === 'thinking' ? { x: 2, y: -3 } : { x: 0, y: 0 }
  return (
    <g className={mood === 'listening' ? 'motion-safe:animate-[bob_0.7s_ease-in-out_infinite]' : ''}>
      <path d="M40 98q-3 9 -12 10M62 96q3 9 12 10" fill="none" stroke="#c98f2a" strokeWidth="6" strokeLinecap="round" />
      <path d="M84 58V8" fill="none" stroke="#f2b544" strokeWidth="7" strokeLinecap="round" />
      <path d="M84 8c2 15 21 15 17 36c-2 -11 -10 -14 -17 -16z" fill="#ff8061" />
      <ellipse cx="51" cy="72" rx="39" ry="29" transform="rotate(-16 51 72)" fill="#f2b544" />
      <ellipse cx="38" cy="56" rx="13" ry="5" transform="rotate(-28 38 56)" fill="#fbdc9a" />
      {worn.eyes ? null : closed ? (
        <path
          d={mood === 'happy' ? 'M30 68q5 -7 10 0M57 64q5 -7 10 0' : 'M30 66q5 5 10 0M57 62q5 5 10 0'}
          fill="none" stroke="#23201a" strokeWidth="3.500" strokeLinecap="round"
        />
      ) : (
        <>
          <ellipse cx="35" cy="66" rx="6.500" ry="7.500" fill="#fffaf0" />
          <ellipse cx="62" cy="62" rx="6.500" ry="7.500" fill="#fffaf0" />
          <circle cx={36 + gaze.x} cy={67 + gaze.y} r="3.800" fill="#23201a" />
          <circle cx={62 + gaze.x} cy={63 + gaze.y} r="3.800" fill="#23201a" />
        </>
      )}
      <path
        d={MOUTHS[mood]}
        fill={mood === 'happy' || mood === 'listening' ? '#23201a' : 'none'}
        stroke="#23201a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      />
      {selected(worn).map(id =>
        <g key={id} data-accessory={id} transform={id === 'bloom' && worn.head ? 'translate(2 0) scale(.8)' : undefined}>
          {accessories[id]}
        </g>)}
    </g>
  )
}

/** Toneling with something to say. The bubble is a live region, so feedback is read out. */
export function Guide({ mood, title, children }: { mood: Mood; title?: string; children?: ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <Toneling mood={mood} className="w-18 shrink-0 sm:w-22" />
      <div
        aria-live="polite"
        className="relative mb-3 min-h-16 grow rounded-2xl rounded-bl-sm bg-panel px-4 py-3 text-pretty"
      >
        {title && <p className="text-lg font-bold">{title}</p>}
        <div className="text-cream/90">{children}</div>
      </div>
    </div>
  )
}
