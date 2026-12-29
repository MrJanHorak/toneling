import { makeAtlasPrompt } from './atlasPrompt'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from './prompts'
import type { Prompt } from './prompts'

export const DAILY_ROUNDS = 5

/** The player's local calendar day as YYYY-MM-DD. Also the daily seed. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Whole days from one YYYY-MM-DD to another. UTC arithmetic, so DST can't shift it. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

/** Same date, same five rounds, for everyone. One round per skill, ending on the map. */
export function dailyPrompts(day: string): Prompt[] {
  const seed = (round: number) => `daily:${day}:${round}`
  return [
    makeSequencePrompt(seed(1), 1),
    makeRhythmPrompt(seed(2), 1, 'simple'),
    makeKeyPrompt(seed(3), 2),
    makeRhythmPrompt(seed(4), 2, 'compound'),
    makeAtlasPrompt(seed(5)),
  ]
}
