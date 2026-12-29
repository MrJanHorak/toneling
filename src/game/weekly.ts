import { daysBetween } from './daily'

// The order is part of the calendar. Keep existing weeks and their rewards stable.
export const themes = [
  { title: 'Melody trail', parts: 's0x1-sgapx1-smemoryx1', skill: 'sequence', prompt: 'Write a melody using only three notes.' },
  { title: 'Pocket grooves', parts: 'rpulsex1-r1simplex1-r2simplex1', skill: 'rhythm', prompt: 'Build a rhythm with an unexpected rest.' },
  { title: 'Sound check', parts: 's0x1-rpulsex1-ax1', skill: 'atlas', prompt: 'Create a three-round warm-up for beginners.' },
  { title: 'Sharp ears', parts: 'omistakex1-odetectx1-omistakex1', skill: 'odd', prompt: 'Change just one note and see who notices.' },
  { title: 'Rolling sixes', parts: 'r1compoundx1-r2compoundx2', skill: 'rhythm', prompt: 'Build a rhythm challenge in 6/8.' },
  { title: 'Call and response', parts: 'smemoryx1-s1x1-sgapx1', skill: 'sequence', prompt: 'Make a melody that sounds like a question.' },
] as const

export function weekly(day: string) {
  const index = Math.floor(daysBetween('2020-01-06', day) / 7)
  const date = new Date(Date.UTC(2020, 0, 6 + index * 7))
  const monday = date.toISOString().slice(0, 10)
  date.setUTCDate(date.getUTCDate() + 6)
  const sunday = date.toISOString().slice(0, 10)
  const theme = themes[((index % themes.length) + themes.length) % themes.length]!
  const code = '1.week' + monday.replaceAll('-', '') + '.' + theme.parts + '.' + encodeURIComponent(theme.title)
  return { ...theme, monday, sunday, code }
}

export function parseWeeks(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return [...new Set(input.filter((date): date is string => typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    weekly(date).monday === date))].sort().reverse().slice(0, 520)
}

export function creditWeek(weeks: string[], code: string, day: string) {
  if (!code.startsWith('1.week')) return weeks
  const current = weekly(day)
  if (code !== current.code || weeks.includes(current.monday)) return weeks
  return [current.monday, ...weeks].sort().reverse().slice(0, 520)
}
