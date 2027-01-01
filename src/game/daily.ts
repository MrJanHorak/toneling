import { makeAtlasPrompt } from './atlasPrompt'
import { listeningQuiz, makeOddPrompt } from './odd'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from './prompts'
import type { Prompt } from './prompts'
import { createRng } from './rng'
import { makeTunerPrompt } from './tuner'
import { makeUnmaskPrompt } from './unmask'

export const DAILY_ROUNDS = 5

/** The player's local calendar day as YYYY-MM-DD. Also the daily seed. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Whole days from one YYYY-MM-DD to another. UTC arithmetic, so DST can't shift it. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

function makeMissingNote(seed: string): Prompt {
  const prompt = makeSequencePrompt(seed, 2)
  return { ...prompt, missing: createRng(`${seed}:gap`).int(1, prompt.steps.length - 1) }
}

/**
 * Same date, same five rounds, for everyone. Rotates deterministically across all skills and
 * drill variations by day of week, always ending on the map.
 */
export function dailyPrompts(day: string): Prompt[] {
  const seed = (round: number) => `daily:${day}:${round}`
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
  const finale = makeAtlasPrompt(seed(5))
  switch (weekday) {
    case 0: // Sunday: Tuner spotlight
      return [makeSequencePrompt(seed(1), 1), makeRhythmPrompt(seed(2), 1, 'simple'), makeKeyPrompt(seed(3), 2), makeTunerPrompt(seed(4), 1), finale]
    case 1: // Monday: Odd-Sound-Out
      return [makeSequencePrompt(seed(1), 1), makeRhythmPrompt(seed(2), 1, 'simple'), makeKeyPrompt(seed(3), 2), makeOddPrompt(seed(4), 'sound'), finale]
    case 2: // Tuesday: Missing note + Stem Unmask
      return [makeMissingNote(seed(1)), makeRhythmPrompt(seed(2), 1, 'simple'), makeKeyPrompt(seed(3), 2), makeUnmaskPrompt(seed(4), 1), finale]
    case 3: // Wednesday: Keep the beat + Tuner
      return [makeSequencePrompt(seed(1), 1), makeRhythmPrompt(seed(2), 1, 'simple', undefined, true), makeKeyPrompt(seed(3), 2), makeTunerPrompt(seed(4), 2), finale]
    case 4: // Thursday: Memory + compound rhythm + Odd (rhythm)
      return [{ ...makeSequencePrompt(seed(1), 2, undefined, 4), id: seed(1), memory: true }, makeRhythmPrompt(seed(2), 2, 'compound'), makeKeyPrompt(seed(3), 2), makeOddPrompt(seed(4), 'rhythm'), finale]
    case 5: // Friday: Stem Unmask + Chord detective
      return [makeSequencePrompt(seed(1), 1), makeRhythmPrompt(seed(2), 1, 'simple'), makeUnmaskPrompt(seed(3), 2), listeningQuiz(seed(4), true), finale]
    default: // Saturday: classic lineup
      return [makeSequencePrompt(seed(1), 1), makeRhythmPrompt(seed(2), 1, 'simple'), makeKeyPrompt(seed(3), 2), makeRhythmPrompt(seed(4), 2, 'compound'), finale]
  }
}
