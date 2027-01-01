import { createContext } from 'react'
import type { Look, OutfitLook } from '../state/wardrobe'

export const Outfit = createContext<OutfitLook>('classic')

const paper = '#fff1ce'
const ink = '#23201a'

export const accessories = {
  classic: null,
  frost: <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path d="M12 71C-2 16 64 1 85 53" fill="none" strokeWidth="10" />
    <path d="M12 71C-2 16 64 1 85 53" fill="none" stroke="#6cc6ee" strokeWidth="5" />
    {[[13, 75], [87, 59]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <ellipse rx="12" ry="15" fill="#a6b8ff" />
      <path d="M0-9V9M-7-4 7 4M-7 4 7-4" stroke={paper} strokeLinecap="round" />
    </g>)}
  </g>,
  bloom: <g transform="translate(26 44)" stroke={ink} strokeWidth="2.5">
    <path d="M4 1Q5-21 29-18Q27 0 4 1" fill="#b9d968" />
    {Array.from({ length: 5 }, (_, i) => <ellipse key={i} transform={`rotate(${i * 72})`} cy="-10" rx="8" ry="11" fill="#f29ac4" />)}
    <circle r="7" fill="#ffda60" />
  </g>,
  sun: <g transform="rotate(-9 51 65)" stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d="M15 60h73M21 60q7 26 26 5v-5m8 0v5q18 21 26-5" fill="#443769" />
    <path d="m30 68 5-5m30 5 5-5" stroke={paper} strokeWidth="3" />
  </g>,
  leaf: <g transform="translate(56 94) rotate(-10)" stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
    <path d="M0 0-19-12l1 7-10 2 7 6-2 8L0 3l23 8-2-8 7-6-10-2 1-7Z" fill="#ed7950" />
    <path d="M-16-1 0 2 16-1" stroke="#ffd879" />
    <rect x="-6" y="-6" width="12" height="14" rx="4" fill="#ffda60" />
  </g>,
  headphones: <g stroke={ink} strokeWidth="4">
    <path d="M14 73C2 21 66 8 85 57" fill="none" strokeWidth="9" />
    <path d="M14 73C2 21 66 8 85 57" fill="none" stroke={paper} strokeWidth="3" />
    <rect x="6" y="62" width="15" height="28" rx="7" fill={paper} />
    <rect x="78" y="48" width="15" height="28" rx="7" fill={paper} />
  </g>,
  scarf: <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
    <path d="M63 95q21 1 34 14l-15 7-21-18" fill="#dc514a" />
    <path d="M74 100l-5 4m13-1-6 6" stroke={paper} />
    <path d="M18 88q39 11 66-9l-3 12q-24 19-58 9Z" fill="#ff8061" />
    <path d="M32 94l2 7m7-6 1 7m17-9 2 7m6-10 3 7" stroke={paper} />
  </g>,
  beret: <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path d="M41 30q-5-12 4-15" stroke="#cba0f5" fill="none" strokeWidth="5" strokeLinecap="round" />
    <path d="M14 56C-15 28 50 13 70 31q11 9-1 13z" fill="#cba0f5" />
    <path d="M13 51q26-15 57-13l1 7Q40 44 16 59Z" fill="#8563ac" />
    <path d="M17 40q6-7 17-9" fill="none" stroke={paper} strokeLinecap="round" />
  </g>,
  cap: <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path d="M13 57q-5-28 24-32 27-4 37 19Z" fill="#5fcbb2" />
    <path d="M36 26q18 3 20 21" fill="none" />
    <path d="M58 46Q25 40 3 61q16 3 55-15Z" fill="#309e96" />
    <circle cx="36" cy="25" r="3" fill={paper} />
    <path d="M25 39l5 3 7-9" fill="none" stroke={paper} />
  </g>,
  beanie: <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path d="M14 48Q9 24 34 20t34 17Z" fill="#ff8061" />
    <path d="M18 39q20-11 43-9" fill="none" stroke={paper} strokeWidth="5" />
    <circle cx="31" cy="16" r="9" fill={paper} />
    <path d="M10 46q24-12 60-11l2 12q-27-2-58 11Z" fill="#e95649" />
    <path d="M22 45l2 5m9-9 2 6m10-8 1 5m10-6 1 5" strokeWidth="2" />
  </g>,
  crown: <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <path d="M19 55 6 25l20 9 8-24 15 19 18-16-2 31Z" fill="#ffda60" />
    <path d="M18 48l46-11 2 8-45 11Z" fill="#ff8061" />
    <path d="M32 32l5-9 8 6-5 9Z" fill="#5fcbb2" strokeWidth="2" />
    <path d="M73 5l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z" fill={paper} stroke="none" />
  </g>,
  glasses: <g transform="rotate(-8 50 65)" stroke={ink} strokeWidth="2.8" fill="none">
    <circle cx="35" cy="66" r="10.5" fill={paper} fillOpacity="0.18" />
    <circle cx="62" cy="62" r="10.5" fill={paper} fillOpacity="0.18" />
    <path d="M45.5 64.5q3 -3 6 -1" strokeLinecap="round" />
    <path d="M16 64h8.5M72.5 60h9" strokeLinecap="round" />
  </g>,
  hearts: <g transform="rotate(-8 50 65)" stroke={ink} strokeWidth="2.6" strokeLinejoin="round">
    <path d="M35 76l-10-9a5.5 5.5 0 0 1 8-7.5l2 2 2-2a5.5 5.5 0 0 1 8 7.5Z" fill="#f29ac4" />
    <path d="M62 72l-10-9a5.5 5.5 0 0 1 8-7.5l2 2 2-2a5.5 5.5 0 0 1 8 7.5Z" fill="#f29ac4" />
    <path d="M44 63h9M16 62h8M73 59h8" fill="none" strokeLinecap="round" />
    <path d="M29 62l3-2m24 0 3-2" stroke={paper} strokeWidth="2" strokeLinecap="round" />
  </g>,
  studio: <g transform="rotate(-8 50 65)" stroke={ink} strokeWidth="3" strokeLinejoin="round">
    <rect x="21" y="55" width="24" height="17" rx="5" fill="#5fcbb2" fillOpacity="0.72" />
    <rect x="51" y="52" width="24" height="17" rx="5" fill="#5fcbb2" fillOpacity="0.72" />
    <path d="M45 61h6M14 60h7M75 58h8" fill="none" strokeLinecap="round" />
    <path d="M26 59l4 9m26-12 4 9" stroke={paper} strokeWidth="2.4" strokeLinecap="round" />
  </g>,
  monocle: <g stroke={ink} strokeWidth="2.6" fill="none">
    <ellipse cx="35" cy="66" rx="6.5" ry="7.5" fill="#fffaf0" stroke="none" />
    <ellipse cx="62" cy="62" rx="6.5" ry="7.5" fill="#fffaf0" stroke="none" />
    <circle cx="36" cy="67" r="3.8" fill={ink} stroke="none" />
    <circle cx="62" cy="63" r="3.8" fill={ink} stroke="none" />
    <circle cx="62" cy="62" r="11.5" stroke="#ffda60" strokeWidth="3" fill={paper} fillOpacity="0.16" />
    <circle cx="62" cy="62" r="11.5" stroke={ink} strokeWidth="1.2" />
    <path d="M72 68q12 10 8 28" stroke="#ffda60" strokeWidth="2.2" strokeLinecap="round" />
  </g>,
  explorer: <g transform="translate(26 42) rotate(-10)" stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
    <circle r="11" fill="#5fcbb2" />
    <path d="M-4 -4q3 1 4 4t4 4M-7 3q4 0 6-3" fill="none" stroke="#b9d968" strokeWidth="3" strokeLinecap="round" />
    <circle r="11" fill="none" stroke="#ffda60" strokeWidth="2" />
  </g>,
  baton: <g transform="translate(76 80) rotate(-32)" stroke={ink} strokeWidth="2" strokeLinecap="round">
    <path d="M-16 0H24" stroke={paper} strokeWidth="4.5" />
    <path d="M-16 0H24" stroke={ink} strokeWidth="1.4" />
    <ellipse cx="-14" cy="0" rx="6.5" ry="4" fill="#8b5a2b" />
  </g>,
  earbuds: <g stroke={ink} strokeWidth="2.4" strokeLinecap="round">
    <circle cx="14" cy="75" r="5" fill={paper} />
    <path d="M14 80v9" stroke={paper} strokeWidth="3.5" />
    <circle cx="88" cy="60" r="5" fill={paper} />
    <path d="M88 65v9" stroke={paper} strokeWidth="3.5" />
  </g>,
  hoops: <g fill="none" stroke="#ffda60" strokeWidth="3.2">
    <circle cx="13" cy="83" r="6" />
    <circle cx="89" cy="68" r="6" />
  </g>,
  earcuff: <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
    <path d="M87 55q6 3 4 10" fill="none" stroke="#ffda60" strokeWidth="3" strokeLinecap="round" />
    <path d="M93 52l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2-4.2-1.6 4.2-1.6Z" fill="#ffda60" />
  </g>,
  ribbon: <g transform="translate(56 95) rotate(-8)" stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
    <path d="M0 0-12-8l-2 15Z" fill="#f29ac4" />
    <path d="M0 0 12-8l2 15Z" fill="#f29ac4" />
    <circle r="4" fill="#ffda60" />
  </g>,
  choker: <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
    <path d="M22 90q30 12 58-5" fill="none" stroke="#23201a" strokeWidth="5.5" strokeLinecap="round" />
    <circle cx="52" cy="95" r="5.5" fill="#5fcbb2" />
    <path d="M52 92v6m-2-4q2-3 4 0" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
  </g>,
  ascot: <g transform="translate(55 95) rotate(-9)" stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
    <path d="M-16-4q16 8 32-2l-7 17q-9 4-18 0Z" fill="#a6b8ff" />
    <ellipse cx="0" cy="-2" rx="7" ry="5" fill="#ffda60" />
  </g>,
  pearls: <g stroke={ink} strokeWidth="1.5">
    {[[27, 89], [35, 93], [43, 95], [52, 95], [61, 93], [69, 90], [77, 85]].map(([x, y]) =>
      <circle key={x} cx={x} cy={y} r="4.2" fill="#fffaf0" />)}
  </g>,
  bucket: <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
    <path d="M18 47q4-23 26-26 24-3 28 17Z" fill="#443769" />
    <path d="M7 51q34-18 76-12l-4 8q-34-7-68 12Z" fill="#5fcbb2" />
    <path d="M17 44q27-11 54-8" fill="none" stroke="#ffda60" strokeWidth="3.5" />
  </g>,
  laurel: <g fill="#ffda60" stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
    <path d="M18 52c-2-18 10-32 26-34" fill="none" strokeWidth="2.5" />
    <path d="M76 42c-3-16-16-24-32-24" fill="none" strokeWidth="2.5" />
    {[[16, 46, -40], [19, 34, -15], [27, 24, 15], [38, 19, 40], [54, 19, 140], [64, 24, 165], [71, 33, -165]].map(([x, y, r]) =>
      <ellipse key={x} cx={x} cy={y} rx="5.5" ry="2.8" transform={`rotate(${r} ${x} ${y})`} />)}
  </g>,
  stars: <g transform="rotate(-8 50 65)" stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
    <path d="M35 53l3.6 7.4 8.2 1.2-6 5.8 1.4 8.2-7.2-3.8-7.2 3.8 1.4-8.2-6-5.8 8.2-1.2Z" fill="#ffda60" />
    <path d="M62 49l3.6 7.4 8.2 1.2-6 5.8 1.4 8.2-7.2-3.8-7.2 3.8 1.4-8.2-6-5.8 8.2-1.2Z" fill="#ffda60" />
    <path d="M46 62h5" fill="none" strokeWidth="2.8" />
  </g>,
  treble: <g transform="translate(27 42) rotate(-8)" stroke={ink} strokeWidth="2" strokeLinejoin="round">
    <circle r="10.5" fill="#cba0f5" />
    <text y="6" textAnchor="middle" fontSize="15" fontWeight="bold" fill={ink} stroke="none">&#119070;</text>
  </g>,
  sharp: <g transform="translate(26 42) rotate(-14)" stroke={ink} strokeWidth="2" strokeLinecap="round">
    <path d="M-8-4h16M-8 4h16M-4-9v18M4-9v18" stroke="#6cc6ee" strokeWidth="3.5" />
    <path d="M-8-4h16M-8 4h16M-4-9v18M4-9v18" stroke={ink} strokeWidth="1.2" />
  </g>,
  vinyl: <g transform="translate(27 42)" stroke={ink} strokeWidth="2">
    <circle r="10.5" fill="#23201a" />
    <circle r="7" fill="none" stroke="#6cc6ee" strokeWidth="1" opacity="0.6" />
    <circle r="4" fill="#ff8061" />
    <circle r="1.4" fill={paper} stroke="none" />
  </g>,
  sticker: <g transform="translate(25 48) rotate(-12)" stroke={ink} strokeWidth="2" strokeLinejoin="round">
    <path d="M0-11 3.3-3.6 11-2.8 5.2 2.4 6.8 10 0 6-6.8 10-5.2 2.4-11-2.8-3.3-3.6Z" fill="#b9d968" />
  </g>,
} satisfies Record<Look, React.ReactNode>

// Crop each piece from the same coordinate system used to dress the mascot.
const bounds = {
  headphones: '0 22 100 74', frost: '-3 13 106 82', scarf: '12 72 91 50', leaf: '23 74 66 40',
  beret: '0 8 82 56', cap: '-2 17 82 52', beanie: '5 1 73 63', crown: '1 0 85 62',
  bloom: '1 18 60 52', sun: '9 46 85 40',
  glasses: '12 48 75 34', hearts: '12 48 75 34', studio: '10 47 78 32', monocle: '26 48 60 52',
  explorer: '12 28 28 28', baton: '55 56 48 36',
  earbuds: '4 50 94 46', hoops: '3 50 96 44', earcuff: '78 46 28 26',
  ribbon: '36 80 40 30', choker: '16 78 72 28', ascot: '34 84 44 30', pearls: '20 78 64 26',
  bucket: '2 14 88 52', laurel: '6 10 78 48', stars: '12 44 76 40',
  treble: '12 28 30 30', sharp: '12 28 28 28', vinyl: '13 28 28 28', sticker: '10 34 30 30',
}

export function AccessoryIcon({ item }: { item: keyof typeof bounds }) {
  return <svg aria-hidden="true" viewBox={bounds[item]}>{accessories[item]}</svg>
}
