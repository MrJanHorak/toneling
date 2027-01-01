import { createContext, useContext, type ReactNode } from 'react'
import { DEFAULT_AVATAR, resolveAvatar, type Avatar } from '../state/avatar'
import { accessories, Outfit } from './Accessories'
import { selected, pieces, type Look } from '../state/wardrobe'

export type Mood = 'asleep' | 'ready' | 'listening' | 'thinking' | 'happy' | 'encouraging'

export const AvatarLook = createContext<Avatar>(DEFAULT_AVATAR)
export const StreakFlair = createContext(0)

const MOUTHS: Record<Mood, string> = {
  asleep: 'M44 79q4 2 8 0',
  ready: 'M40 77q8 8 17 0',
  listening: 'M45 78a4 4.500 0 1 0 8 0a4 4.500 0 1 0 -8 0',
  thinking: 'M42 80q7 -4 14 -1',
  happy: 'M37 75q11 16 23 -2q-11 4 -23 2',
  encouraging: 'M41 78q7 5 15 0',
}

const READY_MOUTHS: Record<Avatar['mouth'], string> = {
  classic: 'M40 77q8 8 17 0',
  grin: 'M38 76q10 13 21 -1q-10 3 -21 1',
  smirk: 'M42 79q8 2 14 -5',
  cat: 'M40 78q4 5 8 0q4 5 8 0',
}

function HairBack({ style, color }: { style: Avatar['hair']; color: string }) {
  if (style === 'ponytail') {
    return (
      <g>
        <path
          d="M22 50c-12 2 -19 14 -14 27c4 -4 8 -9 10 -15c3 6 4 12 3 18c8 -8 10 -19 7 -28z"
          fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
        />
        <circle cx="24" cy="51" r="4" fill="#f29ac4" stroke="#23201a" strokeWidth="1.8" />
      </g>
    )
  }
  if (style === 'sidepony') {
    return (
      <g>
        <path
          d="M72 46c13 0 21 12 18 27c-5 -3 -9 -8 -11 -14c-1 6 -1 12 1 17c-9 -7 -12 -18 -8 -30z"
          fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
        />
        <circle cx="72" cy="48" r="4" fill="#5fcbb2" stroke="#23201a" strokeWidth="1.8" />
      </g>
    )
  }
  if (style === 'waves') {
    return (
      <path
        d="M15 62c-8 10 -8 28 -1 38c6 -2 11 -6 14 -12c14 10 34 10 50 -2c5 6 10 9 16 10c6 -13 4 -30 -5 -41z"
        fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
      />
    )
  }
  if (style === 'braids') {
    return (
      <g fill={color} stroke="#23201a" strokeWidth="2">
        <rect x="10" y="60" width="9" height="12" rx="4.5" />
        <rect x="9" y="70" width="9" height="12" rx="4.5" />
        <rect x="10" y="80" width="9" height="11" rx="4.5" />
        <circle cx="14.5" cy="91" r="3" fill="#ffda60" />
        <rect x="82" y="54" width="9" height="12" rx="4.5" />
        <rect x="83" y="64" width="9" height="12" rx="4.5" />
        <rect x="82" y="74" width="9" height="11" rx="4.5" />
        <circle cx="86.5" cy="85" r="3" fill="#ffda60" />
      </g>
    )
  }
  if (style === 'afro') {
    return (
      <g fill={color} stroke="#23201a" strokeWidth="2.2">
        <circle cx="24" cy="54" r="14" />
        <circle cx="38" cy="40" r="16" />
        <circle cx="56" cy="37" r="17" />
        <circle cx="72" cy="45" r="14" />
        <circle cx="78" cy="60" r="12" />
        <circle cx="18" cy="68" r="11" />
      </g>
    )
  }
  if (style === 'highbun') {
    return (
      <g>
        <circle cx="48" cy="31" r="12.5" fill={color} stroke="#23201a" strokeWidth="2.2" />
        <path d="M38 39q10 4 20 -2" fill="none" stroke="#ffda60" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    )
  }
  if (style === 'buns') {
    return (
      <g>
        <circle cx="26" cy="46" r="10.5" fill={color} stroke="#23201a" strokeWidth="2.2" />
        <circle cx="67" cy="36" r="10.5" fill={color} stroke="#23201a" strokeWidth="2.2" />
      </g>
    )
  }
  return null
}

function Hair({ style, color }: { style: Avatar['hair']; color: string }) {
  if (style === 'none') return null
  if (style === 'curl') {
    return (
      <path
        d="M42 44c0 -10 14 -12 16 -2c4 -6 14 -2 10 6"
        fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
      />
    )
  }
  if (style === 'spiky') {
    return (
      <path
        d="M34 49l6 -14l8 9l8 -13l6 12l8 -7l-2 13"
        fill={color} stroke="#23201a" strokeWidth="2.5" strokeLinejoin="round"
      />
    )
  }
  if (style === 'bob') {
    return (
      <path
        d="M12 72c-1 -23 15 -35 38 -36c19 -1 34 10 37 28c-6 -4 -11 -9 -14 -15c-11 5 -26 7 -41 4c-5 7 -11 14 -20 19z"
        fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
      />
    )
  }
  if (style === 'ponytail' || style === 'sidepony' || style === 'highbun' || style === 'braids') {
    return (
      <path
        d="M21 57c6 -15 24 -22 44 -16c-8 2 -14 5 -18 10c-8 -3 -17 -1 -26 6z"
        fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
      />
    )
  }
  if (style === 'buns') {
    return (
      <path
        d="M22 57c6 -15 24 -22 43 -15c-7 2 -13 5 -17 10c-8 -3 -17 -1 -26 5z"
        fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
      />
    )
  }
  if (style === 'waves') {
    return (
      <path
        d="M15 62c4 -19 22 -28 45 -25c14 2 24 9 29 20c-8 -2 -16 -6 -22 -12c-11 8 -26 11 -39 8c-4 4 -8 7 -13 9z"
        fill={color} stroke="#23201a" strokeWidth="2.2" strokeLinejoin="round"
      />
    )
  }
  if (style === 'afro') {
    return (
      <path
        d="M21 55c5 -12 22 -18 42 -12c-9 1 -17 3 -24 7c-6 -1 -12 1 -18 5z"
        fill={color} stroke="#23201a" strokeWidth="2" strokeLinejoin="round"
      />
    )
  }
  return (
    <path
      d="M27 56c4 -17 24 -22 39 -12c-8 1 -14 5 -18 11c-6 -4 -14 -3 -21 1z"
      fill={color} stroke="#23201a" strokeWidth="2" strokeLinejoin="round"
    />
  )
}

function FaceDetailLayer({ detail, showLashes }: { detail: Avatar['detail']; showLashes: boolean }) {
  if (detail === 'none') return null
  if (detail === 'lashes') {
    if (!showLashes) return null
    return (
      <g stroke="#23201a" strokeWidth="2.2" strokeLinecap="round">
        <path d="M29 61l-3.5 -3M32 59l-2 -3.5M67 57l3 -3.5M69 60l4 -2" />
      </g>
    )
  }
  if (detail === 'dimples') {
    return (
      <g fill="none" stroke="#23201a" strokeWidth="2" strokeLinecap="round" opacity="0.6">
        <path d="M36 77q-2 2 -1 4M61 73q2 1 2 4" />
      </g>
    )
  }
  if (detail === 'mole') {
    return <circle cx="65" cy="76" r="1.8" fill="#23201a" opacity="0.85" />
  }
  return (
    <g transform="translate(26 75) rotate(-14)">
      <rect x="-7" y="-3.2" width="14" height="6.4" rx="2.5" fill="#fff1ce" stroke="#23201a" strokeWidth="1.4" />
      <rect x="-2.4" y="-3.2" width="4.8" height="6.4" fill="#f29ac4" opacity="0.65" />
    </g>
  )
}

function Cheeks({ style }: { style: Avatar['cheeks'] }) {
  if (style === 'none') return null
  if (style === 'blush') {
    return (
      <g opacity="0.45">
        <ellipse cx="28" cy="76" rx="5.5" ry="3.2" fill="#ff8061" />
        <ellipse cx="69" cy="71" rx="5.5" ry="3.2" fill="#ff8061" />
      </g>
    )
  }
  return (
    <g fill="#7c4a1d" opacity="0.72">
      <circle cx="26" cy="74" r="1.4" />
      <circle cx="30" cy="76.5" r="1.2" />
      <circle cx="28.5" cy="72" r="1.1" />
      <circle cx="67" cy="70" r="1.4" />
      <circle cx="71" cy="72" r="1.2" />
      <circle cx="69" cy="68" r="1.1" />
    </g>
  )
}

/** The guide: a notehead with a stem for an antenna. Bobs its flag while music plays. */
export function Toneling({ mood, className = '', avatar }: { mood: Mood; className?: string; avatar?: Avatar }) {
  const ctx = useContext(AvatarLook)
  const resolved = resolveAvatar(avatar ?? ctx)
  return (
    <svg viewBox="0 0 110 120" className={className} role="img" aria-label="Toneling">
      <AvatarLook.Provider value={resolved}>
        <NoteHead mood={mood} />
      </AvatarLook.Provider>
    </svg>
  )
}

export function NoteHead({ mood, fallback = 'classic' }: { mood: Mood; fallback?: Look }) {
  const look = useContext(Outfit)
  const avatar = resolveAvatar(useContext(AvatarLook))
  const streak = useContext(StreakFlair)
  const worn = pieces(look === 'classic' ? fallback : look)
  const closed = mood === 'asleep' || mood === 'happy'
  const hideEyes = worn.eyes === 'sun' || worn.eyes === 'hearts' || worn.eyes === 'monocle' || worn.eyes === 'stars'
  const gaze = mood === 'thinking' ? { x: 2, y: -3 } : { x: 0, y: 0 }
  const stemDown = avatar.stem === 'down'
  const stemX = stemDown ? 18 : 84
  const showSingleFlag = avatar.note === 'eighth' || avatar.note === 'sixteenth'
  const showDoubleFlag = avatar.note === 'sixteenth'
  const isHalf = avatar.note === 'half'
  const mouthPath = mood === 'ready' ? READY_MOUTHS[avatar.mouth] : MOUTHS[mood]
  const fillMouth = mood === 'happy' || mood === 'listening' || (mood === 'ready' && avatar.mouth === 'grin')

  return (
    <g className={mood === 'listening' ? 'motion-safe:animate-[bob_0.7s_ease-in-out_infinite]' : ''}>
      {streak >= 7 && (
        <ellipse cx="52" cy="70" rx="46" ry="37" fill="#f2b544" opacity={streak >= 14 ? '0.2' : '0.12'} />
      )}
      {streak >= 3 && (
        <g aria-hidden="true" data-streak-flair="true">
          <path d="M12 28l1.6 4.4L18 34l-4.4 1.6L12 40l-1.6-4.4L6 34l4.4-1.6Z" fill="#ffda60" />
          {streak >= 7 && (
            <path d="M97 22l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4Z" fill="#fff1ce" />
          )}
          {streak >= 14 && (
            <path d="M95 88l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2Z" fill="#5fcbb2" />
          )}
        </g>
      )}
      <path d="M40 98q-3 9 -12 10M62 96q3 9 12 10" fill="none" stroke={avatar.body} strokeWidth="6" strokeLinecap="round" opacity="0.82" />
      {stemDown ? (
        <path d={`M${stemX} 80V116`} fill="none" stroke={avatar.body} strokeWidth="7" strokeLinecap="round" />
      ) : (
        <path d={`M${stemX} 58V8`} fill="none" stroke={avatar.body} strokeWidth="7" strokeLinecap="round" />
      )}
      {showSingleFlag && (
        stemDown ? (
          <path d={`M${stemX} 116c2 -15 18 -14 15 -31c-2 9 -9 12 -15 14z`} fill={avatar.flag} />
        ) : (
          <path d={`M${stemX} 8c2 15 21 15 17 36c-2 -11 -10 -14 -17 -16z`} fill={avatar.flag} />
        )
      )}
      {showDoubleFlag && (
        stemDown ? (
          <path d={`M${stemX} 102c2 -14 17 -13 14 -28c-2 8 -8 11 -14 13z`} fill={avatar.flag} opacity="0.92" />
        ) : (
          <path d={`M${stemX} 23c2 14 19 14 16 32c-2 -10 -9 -12 -16 -14z`} fill={avatar.flag} opacity="0.92" />
        )
      )}
      <HairBack style={avatar.hair} color={avatar.hairColor} />
      {isHalf ? (
        <>
          <ellipse cx="51" cy="72" rx="39" ry="29" transform="rotate(-16 51 72)" fill="#1f2426" stroke={avatar.body} strokeWidth="8" />
          <ellipse cx="51" cy="72" rx="31" ry="21" transform="rotate(-16 51 72)" fill={avatar.body} opacity="0.22" />
        </>
      ) : (
        <>
          <ellipse cx="51" cy="72" rx="39" ry="29" transform="rotate(-16 51 72)" fill={avatar.body} />
          <ellipse cx="38" cy="56" rx="13" ry="5" transform="rotate(-28 38 56)" fill="#fffaf0" opacity="0.45" />
        </>
      )}
      {avatar.dotted && (
        <circle cx="96" cy="77" r="6" fill={avatar.flag} stroke="#23201a" strokeWidth="2" />
      )}
      <Hair style={avatar.hair} color={avatar.hairColor} />
      {hideEyes ? null : closed ? (
        <path
          d={mood === 'happy' ? 'M30 68q5 -7 10 0M57 64q5 -7 10 0' : 'M30 66q5 5 10 0M57 62q5 5 10 0'}
          fill="none" stroke="#23201a" strokeWidth="3.500" strokeLinecap="round"
        />
      ) : (
        <>
          <ellipse cx="35" cy="66" rx="6.500" ry="7.500" fill="#fffaf0" />
          <ellipse cx="62" cy="62" rx="6.500" ry="7.500" fill="#fffaf0" />
          <circle cx={36 + gaze.x} cy={67 + gaze.y} r="3.800" fill={avatar.eyeColor} />
          <circle cx={62 + gaze.x} cy={63 + gaze.y} r="3.800" fill={avatar.eyeColor} />
        </>
      )}
      <FaceDetailLayer detail={avatar.detail} showLashes={!hideEyes && !closed} />
      <Cheeks style={avatar.cheeks} />
      <path
        d={mouthPath}
        fill={fillMouth ? '#23201a' : 'none'}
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
