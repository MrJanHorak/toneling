import { NoteHead } from '../components/Toneling'
import { GuideDialog } from '../components/GuideDialog'

const paper = '#fff1ce'
const ink = '#16191b'
const gold = '#f2b544'
const coral = '#ff8061'

const topics = [
  {
    title: 'Play as a guest',
    color: 'text-key',
    art: <>
      <g transform="translate(-4 -1) scale(.84)" stroke="none"><NoteHead mood="ready" /></g>
      <circle cx="76" cy="65" r="19" fill={paper} />
      <path d="M71 56v18l14-9Z" fill={ink} />
    </>,
    body: <>Finish every round to earn a stamp. Your guest progress stays in this browser.</>,
  },
  {
    title: 'Earn a weekly pin',
    color: 'text-sequence',
    art: <g transform="rotate(10 54 48)">
      <path d="M35 53 23 89l16-5 7 10 9-33 10 33 7-10 15 5-12-36" fill={coral} />
      <circle cx="55" cy="39" r="32" fill="currentColor" />
      <circle cx="55" cy="39" r="25" fill={paper} />
      <path d="m55 19 6 13 14 2-10 10 2 14-12-7-13 7 3-14-11-10 15-2Z" fill={gold} />
    </g>,
    body: <>Finish three rounds by Sunday. Any score counts. Weekly challenges and daily bonuses leave your Daily Practice streak unchanged.</>,
  },
  {
    title: 'Make your own',
    color: 'text-rhythm',
    art: <g transform="rotate(-9 54 48)">
      <rect x="18" y="13" width="61" height="72" rx="5" fill={paper} />
      <path d="M27 33h42M27 43h42M27 53h42M27 63h42" stroke="#bcae91" strokeWidth="2" />
      <ellipse cx="38" cy="54" rx="7" ry="5" fill={ink} />
      <path d="M44 53V26l14 8" strokeWidth="5" />
      <path d="M52 78l4-18 36-36 13 13-36 36Z" fill={gold} />
      <path d="m85 31 7-7 13 13-7 7Z" fill="currentColor" />
      <path d="m56 60 13 13-17 5Z" fill={paper} />
    </g>,
    body: <>Guests can create and share a link. To publish, sign in before editing, save your challenge and choose <strong>Share with Community</strong> for review.</>,
  },
  {
    title: 'Favorites, Recent and collections',
    color: 'text-tuner',
    art: <g transform="rotate(-6 54 48)">
      <path d="M12 76V20h33l9 10h40v46Z" fill={gold} />
      <rect x="22" y="27" width="63" height="43" rx="4" fill={paper} transform="rotate(12 54 48)" />
      <path d="M12 40h90L91 83H19Z" fill="currentColor" />
      <path d="M56 75C13 47 53 41 56 55c6-14 42-8 0 20Z" fill={coral} />
    </g>,
    body: <>Save up to 40 favorites and follow 20 creators. Recent keeps your last 60 challenges and scores.
      <p className="mt-2 border-l-2 border-current pl-3"><strong>Sharing a collection?</strong> Anyone with its link can play every set, including private ones.</p></>,
  },
  {
    title: 'Remixes, reactions and badges',
    color: 'text-odd',
    art: <>
      <circle cx="45" cy="53" r="36" fill={ink} stroke={paper} />
      <circle cx="45" cy="53" r="27" stroke="#565463" />
      <circle cx="45" cy="53" r="16" fill="currentColor" />
      <circle cx="45" cy="53" r="4" fill={paper} />
      <path d="M55 10h40q8 0 8 8v24q0 8-8 8H78L64 61V50h-9q-8 0-8-8V18q0-8 8-8Z" fill={paper} />
      <path d="M75 42C39 17 71 13 75 25c5-12 35-8 0 17Z" fill={coral} />
    </>,
    body: <>Choose <strong>Remix</strong> when a creator allows copies. Sign in to react. Creators see counts without names. Approved challenges count toward creator badges, even without a public alias.</>,
  },
  {
    title: 'Check or withdraw a submission',
    color: 'text-atlas',
    art: <g transform="rotate(7 54 48)">
      <rect x="19" y="13" width="65" height="77" rx="7" fill={gold} />
      <path d="M27 22h49v60H27Z" fill={paper} />
      <rect x="37" y="7" width="29" height="18" rx="5" fill="currentColor" />
      <path d="M36 37h30M36 50h23M36 63h12" />
      <circle cx="78" cy="66" r="22" fill="currentColor" />
      <path d="m67 66 8 8 14-17" strokeWidth="6" />
    </g>,
    body: <>In <strong>Saved challenges</strong>, refresh sharing status to see the decision. Withdrawing removes the public listing. Existing links still work.</>,
  },
]

export function CommunityGuide() {
  return <GuideDialog title="How Community works"
    className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm font-semibold text-sequence hover:underline"
    trigger={<><span aria-hidden="true" className="grid size-7 place-items-center rounded-full border border-current">?</span><span className="max-[360px]:sr-only">Guide</span></>}>
    <div className="grid gap-2">
      {topics.map(({ title, color, art, body }, index) => (
        <details key={title} open={index === 0}
          className={'group rounded-xl border border-line bg-desk/60 open:border-current/60 open:bg-desk ' + color}>
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-white/5 [&::-webkit-details-marker]:hidden">
            <svg aria-hidden="true" viewBox="0 0 112 100" className="w-12 shrink-0 min-[370px]:w-14">
              <ellipse cx="55" cy="51" rx="50" ry="40" fill="currentColor" opacity=".15" transform="rotate(-15 55 51)" />
              <g stroke={ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">{art}</g>
              <path fill={paper} d="m12 6 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
            </svg>
            <span className="flex-1 font-tape text-xl leading-tight text-balance">{title}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform">
              <path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="px-4 pt-1 pb-4 text-sm leading-relaxed text-cream">{body}</div>
        </details>
      ))}
    </div>
  </GuideDialog>
}
