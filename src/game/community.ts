import { spotKindOf } from './make'
import { dueSpots, type SaveData } from '../state/save'
import { decodeAssignment } from './assignment'
import { daysBetween } from './daily'

const sets = [
  ['sgapx3', 'Missing note'],
  ['smemoryx6', 'Musical memory'],
  ['rpulsex2', 'Keep the beat'],
  ['s0x2-s1x1', 'Follow the melody'],
  ['r1simplex2-r2simplex1', 'From eighths to sixteenths'],
  ['odetectx3', 'Chord detective'],
  ['ax3', 'Three stops around the world'],
  ['omistakex3', 'Find the mistake'],
  ['t1x1-t2x1-t3x1', 'Tune from memory'],
  ['r2compoundx1-r3simplex1', 'Off the beat'],
] as const

export const starters = sets.map(([parts, title], i) => '1.studio' + i + '.' + parts + '.' + encodeURIComponent(title))

export function bonus(day: string) {
  const index = Math.abs(daysBetween('2020-01-01', day)) % sets.length
  return starters[index]!.replace('studio' + index, day.replaceAll('-', ''))
}

export function requiresMic(code: string) {
  return !!decodeAssignment(code)?.parts.some(p => p.custom?.kind === 'sing')
}

const themes = [
  'Write a melody using only three notes.',
  'Build a rhythm with an unexpected rest.',
  'Create a three-round warm-up for beginners.',
  'Change just one note and see who notices.',
  'Build a rhythm challenge in 6/8.',
  'Make a melody that sounds like a question.',
]

export const weeklyTheme = (day: string) =>
  themes[Math.floor(Math.abs(daysBetween('2020-01-06', day)) / 7) % themes.length]!

export function recommended(code: string, save: SaveData) {
  return decodeAssignment(code)?.parts.some(part => {
    const kind = spotKindOf(part.skill)
    return kind && dueSpots(save, kind).length > 0
  }) ?? false
}

// Freeze eligibility before the first time zone (UTC+14) reaches this date.
export const bonusCutoff = (day: string) => new Date(Date.parse(day) - 14 * 3600000)

export function selectBonus<T extends { code: string; daily: boolean }>(day: string, pool: T[]) {
  const eligible = pool.filter(item => item.daily && !requiresMic(item.code))
  if (!eligible.length) return undefined
  return eligible[Math.abs(daysBetween('1970-01-01', day)) % eligible.length]
}
