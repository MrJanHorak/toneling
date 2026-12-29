import type { Skill } from '../game/prompts'
import { NoteHead } from './Toneling'
import { accent } from './ui'

const ink = '#16191b'
const paper = '#fff1ce'
const gold = '#f2b544'
const coral = '#ff8061'

// Small screen-printed props. The mascot and its expressions come from the game guide.
const props = {
  rhythm: <>
    <path d="M103 66l23 22m24-26-18 27" stroke={paper} strokeWidth="5" />
    <path d="M103 86v24q21 9 43 0V86" fill={coral} />
    <path d="M104 90l10 21 11-19 10 19 10-21" stroke={paper} />
    <ellipse cx="124" cy="86" rx="22" ry="6" fill={paper} />
  </>,
  sequence: <>
    <path d="M95 100h16V86h17V72h18v39H95z" fill={paper} />
    <path d="M111 101v10m17-24v24" />
    <g fill={ink} strokeWidth="4">
      <ellipse cx="105" cy="69" rx="6" ry="4" /><ellipse cx="129" cy="58" rx="6" ry="4" />
      <path d="M110 68V47l24-11v22m-24-4 24-11" fill="none" />
    </g>
  </>,
  atlas: <g transform="rotate(22 122 83)">
    <circle cx="122" cy="83" r="25" fill="#6cc6ee" />
    <path d="M99 83h46M122 58c-17 14-17 36 0 50 16-14 16-36 0-50Z" strokeWidth="2" />
    <path d="M88 83h6m56 0h6M122 51v4m0 56v5" />
    <path d="M122 85s-12-12-12-20a12 12 0 1 1 24 0q0 8-12 20Z" fill={coral} />
    <circle cx="122" cy="65" r="4" fill={paper} stroke="none" />
  </g>,
  odd: <>
    <path d="m128 91 16 18" strokeWidth="12" /><path d="m128 91 16 18" stroke={paper} strokeWidth="6" />
    <circle cx="115" cy="76" r="22" fill={paper} />
    <circle cx="115" cy="76" r="16" fill="#9cdef2" />
    <path d="M108 72c1-11 17-9 13 0-1 3-6 3-6 8m0 6v.3" strokeWidth="4" />
  </>,
  key: <>
    <circle cx="122" cy="83" r="28" fill={paper} />
    {Array.from({ length: 12 }, (_, i) => <path key={i} transform={'rotate(' + i * 30 + ' 122 83)'} d="M122 60v5" />)}
    <path d="m134 65-7 22-17 14 7-22Z" fill={coral} />
    <circle cx="122" cy="83" r="4" fill={paper} />
  </>,
  tuner: <g transform="rotate(15 124 86)">
    <rect x="102" y="60" width="45" height="53" rx="7" fill={paper} />
    <path d="M108 85q16-22 33 0M124 87l8-16" />
    <circle cx="124" cy="87" r="3" fill={coral} />
    <path d="M111 101h5m7 0h5m7 0h3" strokeWidth="5" />
  </g>,
  unmask: <g transform="rotate(-9 123 88)">
    <rect x="97" y="62" width="55" height="51" rx="6" fill={paper} />
    {[79, 95, 84].map((y, i) => <g key={i} transform={'translate(' + (110 + 14 * i) + ' 0)'}>
      <path d="M0 71v33" /><rect x="-6" y={y - 4} width="12" height="9" rx="2" fill={coral} />
    </g>)}
  </g>,
  studio: <>
    <circle cx="123" cy="84" r="29" fill={ink} />
    <circle cx="123" cy="84" r="22" stroke="#535b61" />
    <circle cx="123" cy="84" r="15" stroke="#535b61" />
    <circle cx="123" cy="84" r="11" fill={coral} />
    <circle cx="123" cy="84" r="2" fill={paper} stroke="none" />
    <path d="M146 44h10v30l-16 16" stroke={paper} strokeWidth="6" />
  </>,
  trophy: <>
    <path d="M107 62H96q1 23 21 23m22-23h12q-1 23-22 23" strokeWidth="9" />
    <path d="M107 62H96q1 23 21 23m22-23h12q-1 23-22 23" stroke={gold} strokeWidth="3" />
    <path d="M104 56h38q-1 28-15 34v12h11v9h-30v-9h11V90q-14-6-15-34Z" fill={gold} />
    <path d="m123 61 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill={paper} stroke="none" />
  </>,
} satisfies Record<Skill | 'studio' | 'trophy', React.ReactNode>

/** Use the same instrument markings as challenge cards, enlarged for the guide. */
export function ModeIcon({ kind }: { kind: Skill | 'studio' }) {
  return <svg aria-hidden="true" viewBox="78 28 90 100" className="w-12 shrink-0">
    <circle cx="123" cy="78" r="44" fill="currentColor" opacity={kind === 'sequence' ? .66 : .17} />
    <g fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{props[kind]}</g>
    <path fill="currentColor" d="m93 36 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" />
  </svg>
}

export function ChallengeArt({ kind, className = '' }: { kind: keyof typeof props; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 174 132" className={className}
    style={accent(kind === 'studio' ? 'sequence' : kind === 'trophy' ? 'tempo' : kind)}>
    <g fill="var(--accent)">
      <circle cx="85" cy="70" r="59" opacity=".19" />
      <path d="M28 87Q-3 57 35 33T104 29Q153 33 159 71T117 114Q52 135 28 87" />
    </g>
    <ellipse cx="89" cy="114" rx="62" ry="8" fill={ink} opacity=".45" />
    <g transform="translate(8 1) rotate(-6 52 75)">
      <NoteHead mood={kind === 'trophy' ? 'happy' : kind === 'odd' || kind === 'tuner' ? 'thinking' : 'ready'}
        fallback={kind === 'studio' || kind === 'unmask' ? 'headphones' : 'classic'} />
    </g>
    <g fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{props[kind]}</g>
    <path fill={paper} d="m28 7 3 10 10 3-10 3-3 10-3-10-10-3 10-3ZM148 14l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
  </svg>
}

/** The stamp belongs to the first run even while the player practices again. */
export function RoundStrip({ played, count, complete, replay }: {
  played: number; count: number; complete: boolean; replay: boolean
}) {
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <div aria-hidden="true" className="flex min-w-0 flex-[1_0_8rem] gap-0.5">
      {Array.from({ length: count }, (_, i) => <span key={i}
        className={'h-2 flex-1 rounded-sm ' + (i < played ? 'bg-(--accent)' : 'bg-line')} />)}
    </div>
    <span className="text-sm font-semibold">{replay && 'Replay '}{played}/{count}<span className="sr-only"> rounds played</span></span>
    {complete && <span className="-rotate-3 rounded border-2 border-current px-2 font-tape text-lg leading-tight text-good">✓ Complete</span>}
  </div>
}
