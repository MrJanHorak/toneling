import { LEVEL_CHOICES } from './levels'
import type { LevelChoice } from './levels'
import { makePrompt } from './make'
import type { Levels } from './make'
import type { Prompt, Skill } from './prompts'

export interface AssignmentPart {
  skill: Skill
  /** A code from LEVEL_CHOICES. */
  level: string
  count: number
}

export interface Assignment {
  /** Fixes the questions, so a whole class gets the same ones. */
  seed: string
  title: string
  parts: readonly AssignmentPart[]
}

export const MAX_ASSIGNED = 20
export const MAX_TITLE = 60

/** Part of published links, so never change or reuse a letter. */
const LETTERS: Record<Skill, string> = {
  key: 'k', rhythm: 'r', sequence: 's', unmask: 'u', atlas: 'a', tuner: 't', odd: 'o',
}
const SKILL_OF = new Map(Object.entries(LETTERS).map(([skill, letter]) => [letter, skill as Skill]))
const VERSION = '1'

/** Characters some messengers cut off the end of a link are encoded too. */
const encodeText = (text: string) =>
  encodeURIComponent(text).replace(/[.!'()*~_-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

/**
 * The whole assignment as one piece of a link, for example "1.x7f3q2.k2x3-r1simplex2.Week%203":
 * version, seed, rounds as mode + level + "x" + count, and the title. No server keeps anything.
 */
export function encodeAssignment({ seed, title, parts }: Assignment): string {
  const rounds = parts.map((p) => `${LETTERS[p.skill]}${p.level}x${p.count}`).join('-')
  return [VERSION, seed, rounds, encodeText(title.trim().slice(0, MAX_TITLE))].join('.')
}

/** Reads a link. Returns null for anything that isn't a complete, valid assignment. */
export function decodeAssignment(code: string): Assignment | null {
  const [version, seed, rounds, title = '', ...rest] = code.split('.')
  if (version !== VERSION || !seed || !/^[a-z0-9]{1,16}$/.test(seed) || !rounds || rest.length > 0) return null
  const parts: AssignmentPart[] = []
  for (const text of rounds.split('-')) {
    const match = /^([a-z])([a-z0-9]*)x(\d{1,2})$/.exec(text)
    const skill = match && SKILL_OF.get(match[1]!)
    if (!skill || !LEVEL_CHOICES[skill].some((c) => c.code === match[2])) return null
    const count = Number(match[3])
    if (count < 1) return null
    parts.push({ skill, level: match[2]!, count })
  }
  if (roundCount(parts) > MAX_ASSIGNED) return null
  try {
    return { seed, parts, title: decodeURIComponent(title).slice(0, MAX_TITLE) }
  } catch {
    return null // Cut off in the middle of an encoded character.
  }
}

export const roundCount = (parts: readonly AssignmentPart[]) => parts.reduce((sum, p) => sum + p.count, 0)

export const choiceOf = ({ skill, level }: Pick<AssignmentPart, 'skill' | 'level'>): LevelChoice =>
  LEVEL_CHOICES[skill].find((c) => c.code === level) ?? LEVEL_CHOICES[skill][0]!

/** Fills in the levels a part doesn't mention. Nothing here depends on the player's settings. */
const BASE: Levels = {
  keyLevel: 1, rhythmLevel: 1, meter: 'mixed', sequenceTier: 0, tunerLevel: 1, oddKind: 'sound',
}

export function assignmentPrompts({ seed, parts }: Assignment): Prompt[] {
  return parts
    .flatMap((part) => Array.from({ length: part.count }, () => part))
    .map((part, i) => makePrompt(part.skill, { ...BASE, ...choiceOf(part).levels }, `class:${seed}:${i}`))
}
