export const NOTE_SHAPES = ['eighth', 'quarter', 'sixteenth', 'half'] as const
export type NoteShape = (typeof NOTE_SHAPES)[number]

export const STEM_DIRS = ['up', 'down'] as const
export type StemDir = (typeof STEM_DIRS)[number]

export const CHEEK_STYLES = ['none', 'freckles', 'blush'] as const
export type CheekStyle = (typeof CHEEK_STYLES)[number]

export const HAIR_STYLES = [
  'none', 'curl', 'spiky', 'swoop', 'bob', 'ponytail', 'buns', 'waves',
  'braids', 'afro', 'highbun', 'sidepony',
] as const
export type HairStyle = (typeof HAIR_STYLES)[number]

export const FACE_DETAILS = ['none', 'lashes', 'dimples', 'mole', 'bandaid'] as const
export type FaceDetail = (typeof FACE_DETAILS)[number]

export const MOUTH_STYLES = ['classic', 'grin', 'smirk', 'cat'] as const
export type MouthStyle = (typeof MOUTH_STYLES)[number]

export const BODY_COLORS = [
  { hex: '#f2b544', name: 'Amber' },
  { hex: '#ff8061', name: 'Coral' },
  { hex: '#5fcbb2', name: 'Teal' },
  { hex: '#a6b8ff', name: 'Periwinkle' },
  { hex: '#f29ac4', name: 'Pink' },
  { hex: '#b9d968', name: 'Lime' },
  { hex: '#6cc6ee', name: 'Sky' },
  { hex: '#cba0f5', name: 'Lavender' },
] as const

export const FLAG_COLORS = BODY_COLORS

export const EYE_COLORS = [
  { hex: '#23201a', name: 'Ink' },
  { hex: '#3b82f6', name: 'Blue' },
  { hex: '#2f855a', name: 'Green' },
  { hex: '#8b5a2b', name: 'Hazel' },
  { hex: '#d97706', name: 'Amber' },
  { hex: '#7c3aed', name: 'Violet' },
] as const

export const HAIR_COLORS = [
  { hex: '#3b2a20', name: 'Espresso' },
  { hex: '#8b4513', name: 'Auburn' },
  { hex: '#d96b38', name: 'Ginger' },
  { hex: '#e6b95c', name: 'Blonde' },
  { hex: '#b8bcc4', name: 'Silver' },
  { hex: '#23201a', name: 'Ink' },
  { hex: '#ff8061', name: 'Coral' },
  { hex: '#5fcbb2', name: 'Teal' },
  { hex: '#f29ac4', name: 'Pink' },
  { hex: '#cba0f5', name: 'Lavender' },
] as const

export interface Avatar {
  note: NoteShape
  stem: StemDir
  dotted: boolean
  body: string
  flag: string
  eyeColor: string
  hairColor: string
  cheeks: CheekStyle
  hair: HairStyle
  detail: FaceDetail
  mouth: MouthStyle
}

export const DEFAULT_AVATAR: Avatar = {
  note: 'eighth',
  stem: 'up',
  dotted: false,
  body: '#f2b544',
  flag: '#ff8061',
  eyeColor: '#23201a',
  hairColor: '#3b2a20',
  cheeks: 'none',
  hair: 'none',
  detail: 'none',
  mouth: 'classic',
}

const bodySet = new Set<string>(BODY_COLORS.map((c) => c.hex))
const flagSet = new Set<string>(FLAG_COLORS.map((c) => c.hex))
const eyeSet = new Set<string>(EYE_COLORS.map((c) => c.hex))
const hairColorSet = new Set<string>(HAIR_COLORS.map((c) => c.hex))

export function resolveAvatar(value?: Partial<Avatar> | null): Avatar {
  if (!value || typeof value !== 'object') return DEFAULT_AVATAR
  return {
    note: NOTE_SHAPES.includes(value.note as NoteShape) ? (value.note as NoteShape) : DEFAULT_AVATAR.note,
    stem: STEM_DIRS.includes(value.stem as StemDir) ? (value.stem as StemDir) : DEFAULT_AVATAR.stem,
    dotted: typeof value.dotted === 'boolean' ? value.dotted : DEFAULT_AVATAR.dotted,
    body: typeof value.body === 'string' && bodySet.has(value.body) ? value.body : DEFAULT_AVATAR.body,
    flag: typeof value.flag === 'string' && flagSet.has(value.flag) ? value.flag : DEFAULT_AVATAR.flag,
    eyeColor: typeof value.eyeColor === 'string' && eyeSet.has(value.eyeColor) ? value.eyeColor : DEFAULT_AVATAR.eyeColor,
    hairColor: typeof value.hairColor === 'string' && hairColorSet.has(value.hairColor) ? value.hairColor : DEFAULT_AVATAR.hairColor,
    cheeks: CHEEK_STYLES.includes(value.cheeks as CheekStyle) ? (value.cheeks as CheekStyle) : DEFAULT_AVATAR.cheeks,
    hair: HAIR_STYLES.includes(value.hair as HairStyle) ? (value.hair as HairStyle) : DEFAULT_AVATAR.hair,
    detail: FACE_DETAILS.includes(value.detail as FaceDetail) ? (value.detail as FaceDetail) : DEFAULT_AVATAR.detail,
    mouth: MOUTH_STYLES.includes(value.mouth as MouthStyle) ? (value.mouth as MouthStyle) : DEFAULT_AVATAR.mouth,
  }
}

export function isDefaultAvatar(avatar: Avatar): boolean {
  return (
    avatar.note === DEFAULT_AVATAR.note &&
    avatar.stem === DEFAULT_AVATAR.stem &&
    avatar.dotted === DEFAULT_AVATAR.dotted &&
    avatar.body === DEFAULT_AVATAR.body &&
    avatar.flag === DEFAULT_AVATAR.flag &&
    avatar.eyeColor === DEFAULT_AVATAR.eyeColor &&
    avatar.hairColor === DEFAULT_AVATAR.hairColor &&
    avatar.cheeks === DEFAULT_AVATAR.cheeks &&
    avatar.hair === DEFAULT_AVATAR.hair &&
    avatar.detail === DEFAULT_AVATAR.detail &&
    avatar.mouth === DEFAULT_AVATAR.mouth
  )
}

export function parseAvatar(value: unknown): Avatar | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const resolved = resolveAvatar(value as Partial<Avatar>)
  return isDefaultAvatar(resolved) ? undefined : resolved
}
