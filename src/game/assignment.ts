import { pitchPuzzle, puzzleIndex } from './pitchFive'
import { listeningQuiz } from './odd'
import { makeRhythmPrompt, makeSequencePrompt } from './prompts'
import { createRng } from './rng'
import { LEVEL_CHOICES } from './levels'
import type { LevelChoice } from './levels'
import { makePrompt } from './make'
import type { Levels } from './make'
import type { Skill } from './prompts'
import { customPrompt, validCustom, type ChallengePrompt, type CustomMusic } from './customMusic'

export interface AssignmentPart {
  skill: Skill
  /** A code from LEVEL_CHOICES. */
  level: string
  count: number
  custom?: CustomMusic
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
  if (parts.some((part) => part.custom)) {
    const payload = JSON.stringify({ seed, title: title.trim().slice(0, MAX_TITLE), parts })
    return `2.${btoa(Array.from(new TextEncoder().encode(payload), (byte) => String.fromCharCode(byte)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`
  }
  const rounds = parts.map((p) => `${LETTERS[p.skill]}${p.level}x${p.count}`).join('-')
  return [VERSION, seed, rounds, encodeText(title.trim().slice(0, MAX_TITLE))].join('.')
}

/** Reads a link. Returns null for anything that isn't a complete, valid assignment. */
export function decodeAssignment(code: string): Assignment | null {
  if (code.startsWith('2.')) {
    if (code.length > 1100 || !/^2\.[A-Za-z0-9_-]+$/.test(code)) return null
    try {
      const encoded = code.slice(2).replaceAll('-', '+').replaceAll('_', '/')
      const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))
      const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
      if (!data || typeof data !== 'object' || Array.isArray(data)) return null
      const { seed, title, parts } = data as Record<string, unknown>
      if (typeof seed !== 'string' || !/^[a-z0-9]{1,16}$/.test(seed) || typeof title !== 'string' || title.length > MAX_TITLE || !Array.isArray(parts) || parts.length < 1 || parts.length > MAX_ASSIGNED) return null
      for (const part of parts as AssignmentPart[]) {
        if (!part || typeof part !== 'object' || !Number.isInteger(part.count) || part.count < 1 || part.count > MAX_ASSIGNED) return null
        if (part.custom) {
        if (part.count !== 1 || part.level !== 'custom' || !validCustom(part.custom) || part.skill !== ({ rhythm: 'rhythm', melody: 'sequence', 'odd-rhythm': 'odd', 'odd-melody': 'odd', tempo: 'rhythm', tuner: 'tuner', sing: 'sequence', five: 'sequence' }[part.custom.kind])) return null
        } else if (!Object.hasOwn(LEVEL_CHOICES, part.skill) || !LEVEL_CHOICES[part.skill].some((choice) => choice.code === part.level)) return null
      }
      if (roundCount(parts) > MAX_ASSIGNED) return null
      return { seed, title, parts }
    } catch { return null }
  }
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

export function assignmentPrompts({ seed, parts }: Assignment): ChallengePrompt[] {
  let index = 0
  return parts.flatMap(part => {
    const start = index
    return Array.from({ length: part.count }, (_, n) => {
      const id = 'class:' + seed + ':' + index++
      if (part.custom) return customPrompt(part.custom, id)
      if (part.level === 'detect' || part.level === 'mistake') return listeningQuiz(id, part.level === 'detect')
      if (part.level === 'five') return customPrompt({ kind: 'five', pitches: pitchPuzzle(puzzleIndex(seed, start + n)) }, id)
      if (part.level === 'pulse') return makeRhythmPrompt(id, 1, 'simple', undefined, true)
      if (part.level === 'gap') {
        const prompt = makeSequencePrompt(id, 2)
        return { ...prompt, missing: createRng(id + ':gap').int(1, prompt.steps.length - 1) }
      }
      if (part.level === 'memory') {
        const source = 'memory:' + seed + ':' + start + ':' + Math.floor(n / 6)
        return { ...makeSequencePrompt(source, 2, undefined, 3 + n % 6), id, memory: true }
      }
      return makePrompt(part.skill, { ...BASE, ...choiceOf(part).levels }, id)
    })
  })
}

// Older links can still be played even when their author left the title blank.
export function namedChallenge(title: string) {
  return /[^\s\p{C}\p{M}]/u.test(title) && !/^untitled(?:\s+challenge)?$/i.test(title.trim())
}
