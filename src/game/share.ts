import { DAILY_ROUNDS } from './daily'
import type { Skill } from './prompts'
import { MAX_ROUND } from './scoring'

const ICONS: Record<Skill, string> = { key: '🎹', rhythm: '🥁', sequence: '🎼', unmask: '🎚️', atlas: '🌍', tuner: '🎻', odd: '🔍' }
const STEPS = 5

/** Lit squares out of five. Only a perfect round lights them all, and any points light one. */
export const litSquares = (total: number) =>
  total >= MAX_ROUND ? STEPS : Math.min(STEPS - 1, Math.ceil((total / MAX_ROUND) * STEPS))

/**
 * The result as text: scores only. It never mentions a tune, key or country, so friends can
 * still play the same day.
 */
export function shareText(
  { day, totals, streak }: { day: string; totals: readonly number[]; streak: number },
  skills: readonly Skill[],
  link?: string,
): string {
  const sum = totals.reduce((a, b) => a + b, 0).toLocaleString('en-US')
  const max = (DAILY_ROUNDS * MAX_ROUND).toLocaleString('en-US')
  return [
    `Toneling Daily ${day}`,
    `${sum} / ${max}${streak > 1 ? `, ${streak}-day streak` : ''}`,
    ...totals.map((total, i) => {
      const lit = litSquares(total)
      return `${ICONS[skills[i]!]} ${'🟩'.repeat(lit)}${'⬛'.repeat(STEPS - lit)}`
    }),
    ...(link ? [link] : []),
  ].join('\n')
}
