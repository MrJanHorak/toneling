import { spotKindOf } from './make'
import { dueSpots, type SaveData } from '../state/save'
import { decodeAssignment, roundCount } from './assignment'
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

export function suggestions<T extends { code: string; listing?: { handle?: string } }>(
  cards: T[], save: SaveData, day: string,
) {
  const skills = new Set(save.favorites.flatMap(code => decodeAssignment(code)?.parts.map(p => p.skill) ?? []))
  const offset = Math.abs(daysBetween('2020-01-01', day)) % cards.length
  return [...cards.slice(offset), ...cards.slice(0, offset)].flatMap(card => {
    const item = decodeAssignment(card.code)
    if (!item) return []
    const record = save.assignments.find(a => a.code === card.code)
    const unfinished = record && (record.replay ?? record.totals).length < roundCount(item.parts)
    const reasons = [
      unfinished && 'Continue where you left off',
      recommended(card.code, save) && 'Practice a Comeback skill',
      card.listing?.handle && save.following.includes(card.listing.handle) && 'From a creator you follow',
      item.parts.some(p => skills.has(p.skill)) && 'A skill from your favorites',
    ]
    const rank = reasons.findIndex(Boolean)
    return [{ ...card, reason: reasons.find(Boolean) || (record ? 'Play again' : 'Try something new'),
      priority: (record && !unfinished ? 5 : 0) + (rank < 0 ? 4 : rank) }]
  }).sort((a, b) => a.priority - b.priority)
}
