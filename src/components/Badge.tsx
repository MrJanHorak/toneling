const ink = '#23201a'
const paper = '#fff1ce'
const colors = ['#5fcbb2', '#ff8061', '#b9d968', '#cba0f5', '#6cc6ee', '#f29ac4']

// Weekly pins above, career medals below. All artwork is decorative.
const symbols = [
  <g fill={ink}><path d="M36 58V37l23-7v20M36 43l23-7" fill="none" /><ellipse cx="30" cy="58" rx="6" ry="4" /><ellipse cx="53" cy="51" rx="6" ry="4" /></g>,
  <g><path d="M27 43v14q19 9 38 0V43" fill={paper} /><path d="M29 47l8 12 9-11 9 11 8-12" /><ellipse cx="46" cy="43" rx="19" ry="5" fill={paper} /><path d="M29 27l14 12m20-12L51 39" /></g>,
  <g><circle cx="46" cy="45" r="19" /><ellipse cx="46" cy="45" rx="9" ry="19" /><path d="M27 45h38M31 34q15 6 30 0M31 56q15-6 30 0" /></g>,
  <g><circle cx="42" cy="41" r="14" fill={paper} /><path d="M52 51l12 12" strokeWidth="7" /><path d="M36 40l5 5 8-9" /></g>,
  <g>{Array.from({ length: 6 }, (_, i) => <circle key={i} transform={'rotate(' + i * 60 + ' 46 45)'} cx="46" cy="29" r="4" fill={paper} />)}<circle cx="46" cy="45" r="5" fill={ink} /></g>,
  <path d="M24 45h7l5-12 7 25 7-31 6 25 5-12 4 5h4" />,
  <path d="M46 24l6 14 16 2-12 10 3 15-13-8-14 8 3-15-12-10 16-2Z" fill={paper} />,
  <g><circle cx="46" cy="45" r="12" fill={paper} />{Array.from({ length: 8 }, (_, i) => <path key={i} transform={'rotate(' + i * 45 + ' 46 45)'} d="M46 24v4" />)}<path d="M40 45l4 4 8-9" /></g>,
  <g><path d="M25 61l14-23 7 11 9-15 13 27Z" fill={paper} /><path d="M39 39V24l12 4-12 5" /></g>,
  <path d="M28 30h36L43 63h-9l17-26H28Z" fill={paper} />,
  <g><rect x="28" y="30" width="36" height="32" rx="5" fill={paper} /><path d="M28 40h36M37 26v8m18-8v8M39 50l5 5 10-10" /></g>,
  <g><path d="M34 32H25q0 14 13 14m20-14h9q0 14-13 14M46 51v12m-10 0h20" /><path d="M33 27h26q0 25-13 25T33 27Z" fill={paper} /></g>,
  <g><path d="M28 62l4-14 23-23 11 11-23 23Z" fill={paper} /><path d="M32 48l11 11M50 30l11 11M38 54l17-17" /><path d="M47 63h18" /></g>,
  <g><path d="M24 53l22 11 22-11M24 45l22 11 22-11" /><path d="M24 37l22-11 22 11-22 11Z" fill={paper} /></g>,
  <g><path d="M24 32h6q9 0 17 13t14 13h6m-7-7 7 7-7 7M24 58h6q6 0 11-7m10-12q5-7 10-7h6m-7-7 7 7-7 7" strokeWidth="4" /></g>,
  <g><path d="M24 35l12 8 10-18 10 18 12-8-6 25H30Z" fill={paper} /><path d="M30 53h32" /><circle cx="46" cy="44" r="3" fill={ink} /></g>,
]

export function Badge({ index, earned = true, className = 'w-20' }: { index: number; earned?: boolean; className?: string }) {
  return <svg viewBox="0 0 92 100" aria-hidden="true" className={className + (earned ? '' : ' opacity-55 grayscale')}>
    <g stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {index >= 6 && <path d="M26 64 17 97l16-6 9 6 4-20 5 20 10-6 14 6-10-33Z" fill={colors[index % 6]} />}
      <circle cx="46" cy="47" r="40" fill="#a57939" />
      <circle cx="46" cy="44" r="40" fill={paper} />
      <circle cx="46" cy="44" r="33" fill={colors[index % 6]} />
      <path d="M20 44q0-15 14-23" stroke={paper} />
      {symbols[index]}
      {earned && <path d="M75 3l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="#ffda60" strokeWidth="2" />}
    </g>
  </svg>
}
