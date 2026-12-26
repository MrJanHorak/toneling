import { DAILY_ROUNDS, daysBetween } from '../game/daily'
import type { KeyLevel, RhythmLevel, SequenceTier } from '../game/prompts'
import type { RoundResult, ScoredSkill } from '../game/result'
import type { MeterFeel, SyllableSystem } from '../game/rhythm'
import type { PitchLabelSystem } from '../game/theory'

export interface Settings {
  syllables: SyllableSystem
  pitchLabels: PitchLabelSystem
  cadence: boolean
  tempoGuess: boolean
  meter: MeterFeel | 'mixed'
  keyLevel: KeyLevel
  rhythmLevel: RhythmLevel
  sequenceTier: SequenceTier
}

export interface Tally {
  seen: number
  missed: number
}

export interface SaveData {
  version: 1
  settings: Settings
  /** Player's tap latency in ms, or null until calibrated. */
  latencyMs: number | null
  streak: { current: number; best: number; lastDay: string | null }
  skills: Record<ScoredSkill, { rounds: number; points: number }>
  weakSpots: { key: Record<string, Tally>; subdivision: Record<string, Tally> }
  /** Round totals of the daily in progress (or finished) on `day`. */
  daily: { day: string | null; totals: number[] }
  /** Finished dailies, newest first, for the share cards. */
  history: DailyResult[]
}

export interface DailyResult {
  day: string
  totals: number[]
  /** Streak on that day. */
  streak: number
}
const HISTORY = 14

export const LATENCY_RANGE = { min: -100, max: 400 }

export const defaultSave = (): SaveData => ({
  version: 1,
  settings: {
    syllables: 'takadimi',
    pitchLabels: 'solfege',
    cadence: true,
    tempoGuess: false,
    meter: 'mixed',
    keyLevel: 1,
    rhythmLevel: 1,
    sequenceTier: 0,
  },
  latencyMs: null,
  streak: { current: 0, best: 0, lastDay: null },
  skills: {
    key: { rounds: 0, points: 0 },
    rhythm: { rounds: 0, points: 0 },
    tempo: { rounds: 0, points: 0 },
    sequence: { rounds: 0, points: 0 },
    meter: { rounds: 0, points: 0 },
    origin: { rounds: 0, points: 0 },
  },
  weakSpots: { key: {}, subdivision: {} },
  daily: { day: null, totals: [] },
  history: [],
})

// ---------------------------------------------------------------- Loading

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {})
const num = (v: unknown, fallback: number, min = 0, max = Infinity) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const oneOf = <T,>(v: unknown, options: readonly T[], fallback: T) =>
  options.includes(v as T) ? (v as T) : fallback
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

const dailyScores = (v: unknown): number[] =>
  Array.isArray(v) ? v.slice(0, DAILY_ROUNDS).map((t) => num(t, 0, 0, 5000)) : []

function tallies(v: unknown): Record<string, Tally> {
  return Object.fromEntries(
    Object.entries(obj(v)).map(([id, t]) => {
      const seen = num(obj(t).seen, 0)
      return [id, { seen, missed: num(obj(t).missed, 0, 0, seen) }]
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
  return {
    version: 1,
    settings: {
      syllables: oneOf(s.syllables, ['takadimi', 'counting', 'gordon', 'off'], d.settings.syllables),
      pitchLabels: oneOf(s.pitchLabels, ['solfege', 'degrees', 'names'], d.settings.pitchLabels),
      cadence: oneOf(s.cadence, [true, false], d.settings.cadence),
      tempoGuess: oneOf(s.tempoGuess, [true, false], d.settings.tempoGuess),
      meter: oneOf(s.meter, ['mixed', 'simple', 'compound'], d.settings.meter),
      keyLevel: oneOf(s.keyLevel, [1, 2, 3], d.settings.keyLevel),
      rhythmLevel: oneOf(s.rhythmLevel, [1, 2, 3], d.settings.rhythmLevel),
      sequenceTier: oneOf(s.sequenceTier, [0, 1, 2, 3], d.settings.sequenceTier),
    },
    latencyMs:
      typeof raw.latencyMs === 'number'
        ? num(raw.latencyMs, 0, LATENCY_RANGE.min, LATENCY_RANGE.max)
        : null,
    streak: { current: num(streak.current, 0), best: num(streak.best, 0), lastDay: day(streak.lastDay) },
    skills: {
      key: skill('key'),
      rhythm: skill('rhythm'),
      tempo: skill('tempo'),
      sequence: skill('sequence'),
      meter: skill('meter'),
      origin: skill('origin'),
    },
    weakSpots: { key: tallies(weak.key), subdivision: tallies(weak.subdivision) },
    daily: { day: day(daily.day), totals: dailyScores(daily.totals) },
    history: (Array.isArray(raw.history) ? raw.history : []).flatMap((entry): DailyResult[] => {
      const played = day(obj(entry).day)
      const totals = dailyScores(obj(entry).totals)
      return played && totals.length === DAILY_ROUNDS
        ? [{ day: played, totals, streak: num(obj(entry).streak, 1, 1) }]
        : []
    }).slice(0, HISTORY),
  }
}

// ---------------------------------------------------------------- Updates

export function withRound(data: SaveData, result: RoundResult): SaveData {
  const skills = { ...data.skills }
  for (const { skill, points } of result.scores) {
    skills[skill] = { rounds: skills[skill].rounds + 1, points: skills[skill].points + points }
  }
  const weakSpots = { key: { ...data.weakSpots.key }, subdivision: { ...data.weakSpots.subdivision } }
  for (const { kind, id, missed } of result.tested) {
    const old = weakSpots[kind][id] ?? { seen: 0, missed: 0 }
    weakSpots[kind][id] = { seen: old.seen + 1, missed: old.missed + (missed ? 1 : 0) }
  }
  return { ...data, skills, weakSpots }
}

/** Today's finished rounds. A different day starts empty. */
export const dailyTotals = (data: SaveData, today: string) =>
  data.daily.day === today ? data.daily.totals : []

/** Adds a daily round. The fifth one extends the streak, at most once per day. */
export function withDailyRound(data: SaveData, today: string, total: number): SaveData {
  const before = dailyTotals(data, today)
  if (before.length >= DAILY_ROUNDS) return data
  const totals = [...before, total]
  const next = { ...data, daily: { day: today, totals } }
  if (totals.length < DAILY_ROUNDS || data.streak.lastDay === today) return next
  const { lastDay } = data.streak
  const current = lastDay && daysBetween(lastDay, today) === 1 ? data.streak.current + 1 : 1
  return {
    ...next,
    history: [{ day: today, totals, streak: current }, ...data.history].slice(0, HISTORY),
    streak: { current, best: Math.max(current, data.streak.best), lastDay: today },
  }
}

/** The streak as of today: it survives until a whole day has been missed. */
export function activeStreak({ streak }: SaveData, today: string): number {
  return streak.lastDay && daysBetween(streak.lastDay, today) <= 1 ? streak.current : 0
}

/** Average accuracy 0..1, or null before the first round. */
export function accuracy(data: SaveData, skill: ScoredSkill): number | null {
  const { rounds, points } = data.skills[skill]
  return rounds === 0 ? null : points / (rounds * 1000)
}

/** Items missed at least a third of the time, worst first. */
export function weakest(tally: Record<string, Tally>, count: number): string[] {
  return Object.entries(tally)
    .map(([id, { seen, missed }]) => ({ id, missed, rate: seen ? missed / seen : 0 }))
    .filter(({ rate }) => rate >= 1 / 3)
    .sort((a, b) => b.rate - a.rate || b.missed - a.missed)
    .slice(0, count)
    .map(({ id }) => id)
}
