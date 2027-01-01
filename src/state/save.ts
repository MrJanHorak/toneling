import { basicStyle, earnedStyle, portraitColors, type PortraitColor, type Style } from './profile'
import { creditWeek, parseWeeks } from '../game/weekly'
import { parseAvatar, type Avatar } from './avatar'
import { restoreLook, type OutfitLook } from './wardrobe'
import { parseFollowing, parseCollections, type Collection } from './discovery'
import { decodeAssignment, roundCount } from '../game/assignment'
import { LESSONS, LESSON_GOAL, LESSON_PASS } from '../game/path'
import { DAILY_ROUNDS, daysBetween } from '../game/daily'
import type { Levels } from '../game/make'
import { SCORED_SKILLS, SPOT_KINDS } from '../game/result'
import type { RoundResult, ScoredSkill, SpotKind } from '../game/result'
import type { SyllableSystem } from '../game/rhythm'
import type { PitchLabelSystem } from '../game/theory'

export interface Settings extends Levels {
  syllables: SyllableSystem
  pitchLabels: PitchLabelSystem
  cadence: boolean
  tempoGuess: boolean
}

export interface Tally {
  seen: number
  missed: number
  /** Rounds in which this still has to go right before it leaves the comeback queue. */
  owed: number
}
/** A miss has to be made good this many times. */
export const COMEBACKS = 2
/** Streak freezes earned every 7-day milestone, capped at 2 held. */
export const MAX_FREEZES = 2
export const FREEZE_INTERVAL = 7

export interface SaveData {
  version: 1
  weeks: string[]
  style: Style
  portrait: PortraitColor
  look: OutfitLook
  avatar?: Avatar
  finishedChallenge: boolean
  settings: Settings
  /** Player's tap latency in ms, or null until calibrated. */
  latencyMs: number | null
  /** The same for claps into the microphone, which take another way in. */
  clapLatencyMs: number | null
  streak: { current: number; best: number; lastDay: string | null; freezes?: number; freezeMilestone?: number }
  skills: Record<ScoredSkill, { rounds: number; points: number }>
  weakSpots: Record<SpotKind, Record<string, Tally>>
  /** Round totals of the daily in progress (or finished) on `day`. */
  daily: { day: string | null; totals: number[] }
  /** Finished dailies, newest first, for the share cards. */
  history: DailyResult[]
  following: string[]
  collections: Collection[]
  favorites: string[]
  /** Shared challenges played, most recent first. */
  assignments: AssignmentProgress[]
  /** Successful rounds in each guided lesson, capped at its goal. */
  path: Record<string, number>
}

export interface AssignmentProgress {
  /** The assignment as it stands in its link. */
  code: string
  totals: number[]
  best?: number
  replay?: number[]
}
const ASSIGNMENTS = 60
export const MAX_FAVORITES = 40

export interface DailyResult {
  day: string
  totals: number[]
  /** Streak on that day. */
  streak: number
}
const HISTORY = 14

export const LATENCY_RANGE = { min: -100, max: 400 }

const bySkill = <T,>(value: (skill: ScoredSkill) => T) =>
  Object.fromEntries(SCORED_SKILLS.map((id) => [id, value(id)])) as Record<ScoredSkill, T>

export const defaultSave = (): SaveData => ({
  version: 1,
  weeks: [],
  style: { ...basicStyle },
  portrait: 'gold',
  look: 'classic',
  finishedChallenge: false,
  settings: {
    syllables: 'takadimi',
    pitchLabels: 'solfege',
    cadence: true,
    tempoGuess: false,
    meter: 'mixed',
    keyLevel: 1,
    rhythmLevel: 1,
    sequenceTier: 0,
    tunerLevel: 1,
    oddKind: 'sound',
  },
  latencyMs: null,
  clapLatencyMs: null,
  streak: { current: 0, best: 0, lastDay: null },
  skills: bySkill(() => ({ rounds: 0, points: 0 })),
  weakSpots: { key: {}, interval: {}, subdivision: {} },
  daily: { day: null, totals: [] },
  history: [],
  following: [],
  collections: [],
  favorites: [],
  assignments: [],
  path: {},
})

// ---------------------------------------------------------------- Loading

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {})
const num = (v: unknown, fallback: number, min = 0, max = Infinity) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const oneOf = <T,>(v: unknown, options: readonly T[], fallback: T) =>
  options.includes(v as T) ? (v as T) : fallback
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

const latency = (v: unknown) =>
  typeof v === 'number' ? num(v, 0, LATENCY_RANGE.min, LATENCY_RANGE.max) : null

const dailyScores = (v: unknown): number[] =>
  Array.isArray(v) ? v.slice(0, DAILY_ROUNDS).map((t) => num(t, 0, 0, 5000)) : []

function tallies(v: unknown): Record<string, Tally> {
  return Object.fromEntries(
    Object.entries(obj(v)).map(([id, t]) => {
      const seen = num(obj(t).seen, 0)
      const missed = num(obj(t).missed, 0, 0, seen)
      // Saves from before the queue existed: bring back what was missed often.
      const owed = num(obj(t).owed, seen > 0 && missed / seen >= 1 / 3 ? 1 : 0, 0, COMEBACKS)
      return [id, { seen, missed, owed }]
    }),
  )
}

/** Accepts anything that was in storage and returns valid data, keeping every usable field. */
export function parseSave(text: string | null): SaveData {
  const d = defaultSave()
  let raw: Json
  try {
    raw = obj(JSON.parse(text ?? 'null'))
  } catch {
    return d
  }
  const s = obj(raw.settings)
  const streak = obj(raw.streak)
  const skills = obj(raw.skills)
  const weak = obj(raw.weakSpots)
  const daily = obj(raw.daily)
  const skill = (id: ScoredSkill) => ({
    rounds: num(obj(skills[id]).rounds, 0),
    points: num(obj(skills[id]).points, 0),
  })
  const save: SaveData = {
    version: 1,
    weeks: parseWeeks(raw.weeks),
    style: { ...basicStyle },
    portrait: oneOf(raw.portrait, portraitColors, d.portrait),
    look: 'classic',
    finishedChallenge: raw.finishedChallenge === true,
    settings: {
      syllables: oneOf(s.syllables, ['takadimi', 'counting', 'gordon', 'off'], d.settings.syllables),
      pitchLabels: oneOf(s.pitchLabels, ['solfege', 'degrees', 'names'], d.settings.pitchLabels),
      cadence: oneOf(s.cadence, [true, false], d.settings.cadence),
      tempoGuess: oneOf(s.tempoGuess, [true, false], d.settings.tempoGuess),
      meter: oneOf(s.meter, ['mixed', 'simple', 'compound'], d.settings.meter),
      keyLevel: oneOf(s.keyLevel, [1, 2, 3], d.settings.keyLevel),
      rhythmLevel: oneOf(s.rhythmLevel, [1, 2, 3], d.settings.rhythmLevel),
      sequenceTier: oneOf(s.sequenceTier, [0, 1, 2, 3], d.settings.sequenceTier),
      tunerLevel: oneOf(s.tunerLevel, [1, 2, 3], d.settings.tunerLevel),
      oddKind: oneOf(s.oddKind, ['sound', 'chord', 'rhythm', 'tune'], d.settings.oddKind),
    },
    latencyMs: latency(raw.latencyMs),
    clapLatencyMs: latency(raw.clapLatencyMs),
    streak: {
      current: num(streak.current, 0),
      best: num(streak.best, 0),
      lastDay: day(streak.lastDay),
      ...(streak.freezes !== undefined ? { freezes: num(streak.freezes, 0, 0, MAX_FREEZES) } : {}),
      ...(streak.freezeMilestone !== undefined ? { freezeMilestone: num(streak.freezeMilestone, 0) } : {}),
    },
    skills: bySkill(skill),
    weakSpots: {
      key: tallies(weak.key),
      interval: tallies(weak.interval),
      subdivision: tallies(weak.subdivision),
    },
    daily: { day: day(daily.day), totals: dailyScores(daily.totals) },
    history: (Array.isArray(raw.history) ? raw.history : []).flatMap((entry): DailyResult[] => {
      const played = day(obj(entry).day)
      const totals = dailyScores(obj(entry).totals)
      return played && totals.length === DAILY_ROUNDS
        ? [{ day: played, totals, streak: num(obj(entry).streak, 1, 1) }]
        : []
    }).slice(0, HISTORY),
    path: Object.fromEntries(LESSONS.map(({ id }) => [id, Math.floor(num(obj(raw.path)[id], 0, 0, LESSON_GOAL))] as const).filter(([, count]) => count > 0)),
    following: parseFollowing(raw.following),
    collections: parseCollections(raw.collections),
    favorites: [...new Set((Array.isArray(raw.favorites) ? raw.favorites : []).filter((c): c is string =>
      typeof c === 'string' && c.length <= 1100 && !!decodeAssignment(c)))].slice(0, MAX_FAVORITES),
    assignments: (Array.isArray(raw.assignments) ? raw.assignments : []).flatMap((entry): AssignmentProgress[] => {
      const { code, totals, replay, best } = obj(entry)
      const assignment = typeof code === 'string' ? decodeAssignment(code) : null
      if (!assignment || !Array.isArray(totals)) return []
      const rounds = totals.slice(0, roundCount(assignment.parts)).map((t) => num(t, 0, 0, 5000))
      const item: AssignmentProgress = { code: code as string, totals: rounds }
      if (rounds.length === roundCount(assignment.parts)) {
        if (Array.isArray(replay)) item.replay = replay.slice(0, rounds.length).map(t => num(t, 0, 0, 5000))
        if (typeof best === 'number') item.best = num(best, 0, sum(rounds), rounds.length * 5000)
      }
      return [item]
    }).slice(0, ASSIGNMENTS),
  }
  // Old saves have only Recent. Keep the unlock when that list rolls over.
  save.finishedChallenge ||= save.assignments.some(completed)
  save.style = earnedStyle(save, raw.style)
  save.look = restoreLook(save, raw.look)
  const avatar = parseAvatar(raw.avatar)
  if (avatar) save.avatar = avatar
  return save
}

/** Credit a successful lesson round without changing practice settings. */
export function withLessonRound(data: SaveData, id: string, points: number): SaveData {
  if (!LESSONS.some((lesson) => lesson.id === id) || !Number.isFinite(points) || points < LESSON_PASS) return data
  return { ...data, path: { ...data.path, [id]: Math.min(LESSON_GOAL, (data.path[id] ?? 0) + 1) } }
}

// ---------------------------------------------------------------- Updates

export function withRound(data: SaveData, result: RoundResult): SaveData {
  const skills = { ...data.skills }
  for (const { skill, points } of result.scores) {
    skills[skill] = { rounds: skills[skill].rounds + 1, points: skills[skill].points + points }
  }
  const weakSpots = { ...data.weakSpots }
  for (const kind of SPOT_KINDS) {
    const tested = result.tested.filter((t) => t.kind === kind)
    if (tested.length === 0) continue
    weakSpots[kind] = { ...weakSpots[kind] }
    // The same subdivision can appear twice in one round. That is still one comeback.
    for (const id of new Set(tested.map((t) => t.id))) {
      const tries = tested.filter((t) => t.id === id)
      const missed = tries.filter((t) => t.missed).length
      const old = weakSpots[kind][id] ?? { seen: 0, missed: 0, owed: 0 }
      weakSpots[kind][id] = {
        seen: old.seen + tries.length,
        missed: old.missed + missed,
        owed: missed > 0 ? COMEBACKS : Math.max(0, old.owed - 1),
      }
    }
  }
  return { ...data, skills, weakSpots }
}

/** Finished days stay complete even after another day's rounds replace the active run. */
export function dailyTotals(data: SaveData, day: string): readonly number[] {
  return data.history.find((result) => result.day === day)?.totals
    ?? (data.daily.day === day ? data.daily.totals : [])
}

/** Adds a daily round. The fifth one extends the streak, at most once per day. */
export function withDailyRound(data: SaveData, today: string, total: number): SaveData {
  const before = dailyTotals(data, today)
  if (before.length >= DAILY_ROUNDS) return data
  const totals = [...before, total]
  const next = { ...data, daily: { day: today, totals } }
  if (totals.length < DAILY_ROUNDS || data.streak.lastDay === today) return next
  const { lastDay } = data.streak
  const gap = lastDay ? daysBetween(lastDay, today) : Infinity
  const prevFreezes = data.streak.freezes ?? 0
  const prevMilestone = data.streak.freezeMilestone ?? 0
  let current = 1
  let freezes = prevFreezes
  let freezeMilestone = prevMilestone
  if (gap === 1) {
    current = data.streak.current + 1
  } else if (gap === 2 && prevFreezes > 0) {
    current = data.streak.current + 1
    freezes = prevFreezes - 1
  } else {
    current = 1
    freezeMilestone = 0
  }
  if (current >= FREEZE_INTERVAL && current > freezeMilestone && current % FREEZE_INTERVAL === 0) {
    freezeMilestone = current
    freezes = Math.min(MAX_FREEZES, freezes + 1)
  }
  return {
    ...next,
    history: [{ day: today, totals, streak: current }, ...data.history].slice(0, HISTORY),
    streak: {
      current,
      best: Math.max(current, data.streak.best),
      lastDay: today,
      ...(freezes > 0 ? { freezes } : {}),
      ...(freezeMilestone > 0 ? { freezeMilestone } : {}),
    },
  }
}

export const assignmentTotals = (data: SaveData, code: string) =>
  data.assignments.find((a) => a.code === code)?.totals ?? []

function completed(entry: AssignmentProgress) {
  const item = decodeAssignment(entry.code)
  return !!item && entry.totals.length === roundCount(item.parts)
}

export function withAssignmentRound(data: SaveData, code: string, total: number, day?: string): SaveData {
  const entry = { code, totals: [...assignmentTotals(data, code), total] }
  return {
    ...data, finishedChallenge: data.finishedChallenge || completed(entry),
    weeks: day && completed(entry) ? creditWeek(data.weeks, code, day) : data.weeks,
    assignments: [entry, ...data.assignments.filter((a) => a.code !== code)].slice(0, ASSIGNMENTS),
  }
}

/** The streak as of today: it survives one missed day when a freeze is available. */
export function activeStreak({ streak }: SaveData, today: string): number {
  if (!streak.lastDay || streak.current <= 0) return 0
  const gap = daysBetween(streak.lastDay, today)
  if (gap <= 1) return streak.current
  if (gap === 2 && (streak.freezes ?? 0) > 0) return streak.current
  return 0
}

/** Average accuracy 0..1, or null before the first round. */
export function accuracy(data: SaveData, skill: ScoredSkill): number | null {
  const { rounds, points } = data.skills[skill]
  return rounds === 0 ? null : Math.min(1, points / (rounds * 1000))
}

/** What still has to come back, the most often missed first. */
export function dueSpots(data: SaveData, kind: SpotKind): string[] {
  return Object.entries(data.weakSpots[kind])
    .filter(([, t]) => t.owed > 0)
    .map(([id, t]) => ({ id, rate: t.seen ? t.missed / t.seen : 0, missed: t.missed }))
    .sort((a, b) => b.rate - a.rate || b.missed - a.missed)
    .map(({ id }) => id)
}

export const sum = (scores: readonly number[]) => scores.reduce((a, b) => a + b, 0)

export function replayChallenge(data: SaveData, code: string, score?: number, day?: string): SaveData {
  const entry = data.assignments.find(a => a.code === code)
  const assignment = decodeAssignment(code)
  if (!entry || !assignment || entry.totals.length !== roundCount(assignment.parts)) return data
  const previous = entry.replay ?? []
  if (score !== undefined && (!entry.replay || previous.length >= entry.totals.length)) return data
  const replay = score === undefined ? [] : [...previous, score]
  const best = Math.max(entry.best ?? sum(entry.totals), replay.length === entry.totals.length ? sum(replay) : 0)
  const weeks = day && replay.length === entry.totals.length ? creditWeek(data.weeks, code, day) : data.weeks
  return { ...data, weeks, assignments: [{ ...entry, best, replay }, ...data.assignments.filter(a => a.code !== code)] }
}
