import { type Portrait, type PortraitColor, titles, profileBadges } from '../state/profile'
import { defaultSave } from '../state/save'
import { outfitName } from '../state/wardrobe'
import { Outfit } from './Accessories'
import { Badge } from './Badge'
import { Toneling } from './Toneling'

export const swatches: Record<PortraitColor, string> = {
  gold: 'bg-key', coral: 'bg-rhythm', mint: 'bg-sequence', sky: 'bg-tuner', lilac: 'bg-odd',
}

const badges = profileBadges(defaultSave())

export function PlayerPortrait({ value, small = false }: { value: Portrait; small?: boolean }) {
  const { portrait, look, badge, frame } = value
  return <span className={'relative isolate grid shrink-0 place-items-center rounded-full ' + (small ? 'size-8 ' : 'size-20 min-[380px]:size-24 sm:size-28 ') + swatches[portrait]}>
    <span className={'absolute -z-10 rounded-full border border-white/30 bg-desk/65 ' + (small ? 'inset-0.5' : 'inset-1')} />
    <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
      {frame === 'plain' && <path d="m24 13 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff1ce" />}
      {frame === 'vinyl' && <g fill="none" stroke="#16191b">
        <circle cx="60" cy="60" r="55" strokeWidth="9" />
        <circle cx="60" cy="60" r="55" stroke="#efe9db" strokeDasharray="16 6 28 36" strokeWidth="2" />
        <circle cx="60" cy="60" r="50" stroke="#efe9db" />
      </g>}
      {frame === 'stars' && Array.from({ length: 8 }, (_, i) =>
        <path key={i} transform={`rotate(${i * 45} 60 60)`} d="m60-4 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" stroke="#23201a" fill="#fff1ce" />)}
      {frame === 'encore' && <g fill="#ffda60" stroke="#23201a" strokeWidth="1.5">
        <circle cx="60" cy="60" r="58" fill="none" stroke="#ffda60" strokeWidth="4" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 60 60)`} d="M54 1 60-5 66 1 60 9Z" />)}
      </g>}
    </svg>
    <Outfit.Provider value={look}><Toneling mood="happy" className="w-3/4" /></Outfit.Provider>
    {badge >= 0 && <Badge index={badge} className="absolute -right-1 -bottom-1 w-2/5 drop-shadow-md" />}
  </span>
}

export function PortraitCaption({ value }: { value: Portrait }) {
  return <div className="text-sm">
    {value.title !== 'none' && <p className="font-semibold text-key">{titles[value.title].label}</p>}
    <p className="text-muted">{value.badge >= 0 ? badges[value.badge]?.title : outfitName(value.look)}</p>
  </div>
}
