import { badgeBook } from './badges'
import type { SaveData } from './save'
import { compact, pieces, validLook, type OutfitLook } from './wardrobe'

export const portraitColors = ['gold', 'coral', 'mint', 'sky', 'lilac'] as const
export type PortraitColor = typeof portraitColors[number]

export const frames = {
  plain: { label: 'Classic', goal: '', earned: () => true },
  vinyl: { label: 'Vinyl', goal: 'Finish a shared or Community challenge', earned: (s: SaveData) => s.finishedChallenge },
  stars: { label: 'Starlight', goal: 'Reach a three-day streak', earned: (s: SaveData) => s.streak.best >= 3 },
  encore: { label: 'Encore', goal: 'Finish four weekly challenges', earned: (s: SaveData) => s.weeks.length >= 4 },
}

export const titles = {
  none: { label: 'No title', goal: '', earned: () => true },
  melody: { label: 'Melody Maker', goal: 'Score five sequence rounds', earned: (s: SaveData) => s.skills.sequence.rounds >= 5 },
  rhythm: { label: 'Rhythm Architect', goal: 'Score five rhythm rounds', earned: (s: SaveData) => s.skills.rhythm.rounds >= 5 },
  key: { label: 'Key Keeper', goal: 'Score five key rounds', earned: (s: SaveData) => s.skills.key.rounds >= 5 },
  atlas: { label: 'Tune Explorer', goal: 'Score five Tune Atlas rounds', earned: (s: SaveData) => s.skills.origin.rounds >= 5 },
}

export interface Style {
  frame: keyof typeof frames
  title: keyof typeof titles
  badge: number
}

export const basicStyle: Style = { frame: 'plain', title: 'none', badge: -1 }
export interface Portrait extends Style { portrait: PortraitColor; look: OutfitLook }

// Index order matches the existing pin and medal artwork.
export function profileBadges(save: SaveData) {
  const { weeklyPins, achievements } = badgeBook(save)
  return [
    ...weeklyPins.map(({title, earned}) => ({ title, earned })),
    ...achievements.map(({title, value, target}) => ({ title, earned: value >= target })),
  ]
}

export function earnedStyle(save: SaveData, value: unknown): Style {
  const style = value as Partial<Style> | null
  const { frame, title, badge } = style ?? {}
  return {
    frame: typeof frame === 'string' && Object.hasOwn(frames, frame) && frames[frame].earned(save) ? frame : 'plain',
    title: typeof title === 'string' && Object.hasOwn(titles, title) && titles[title].earned(save) ? title : 'none',
    badge: typeof badge === 'number' && Number.isInteger(badge) && profileBadges(save)[badge]?.earned ? badge : -1,
  }
}

// Project only decorative choices. Never write a save or an account identifier here.
export function portraitOf(save: SaveData): Portrait {
  return { portrait: save.portrait, look: save.look, ...earnedStyle(save, save.style) }
}

export function readPortrait(data: Record<string, unknown>): Portrait | null {
  const { portrait, look, frame, title, badge } = data as Partial<Portrait>
  if (!portrait || !portraitColors.includes(portrait) || !validLook(look)
    || typeof frame !== 'string' || !Object.hasOwn(frames, frame)
    || typeof title !== 'string' || !Object.hasOwn(titles, title)
    || typeof badge !== 'number' || !Number.isInteger(badge) || badge < -1 || badge >= 12) return null
  return { portrait, look: compact(pieces(look)), frame, title, badge }
}
