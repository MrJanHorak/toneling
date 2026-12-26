import { contourOf, sameKey, signedFifths } from './theory'
import type { Direction, KeyMode, PitchClass, Step } from './theory'

/** Every sub-skill scores 0..1000. */
export const MAX_SKILL = 1000
/** Every round is worth 5000, five rounds make 25,000. */
export const MAX_ROUND = 5000

export type ScoreBadge = 'Relative Key!' | 'Right Tonic, Wrong Mode!' | 'Half/Double-Time Pulse!'

export interface SkillScore {
  points: number
  badge?: ScoreBadge
}

const RELATIVE_KEY_POINTS = 850
const PARALLEL_KEY_POINTS = 650

// ---------------------------------------------------------------- Key

export function scoreKey(
  guessTonic: PitchClass,
  guessMode: KeyMode,
  trueTonic: PitchClass,
  trueMode: KeyMode,
): SkillScore & { steps: number } {
  const guess = { tonic: guessTonic, mode: guessMode }
  const truth = { tonic: trueTonic, mode: trueMode }
  const steps = Math.abs(signedFifths(guess, truth))
  const base = Math.round(MAX_SKILL * Math.exp(-0.45 * steps))

  if (sameKey(guess, truth)) return { points: MAX_SKILL, steps }
  if (steps === 0) {
    // The brief says max(850, base), but relative keys share a signature, so base is
    // always 1000 here and a wrong answer would tie with the exact one. The design
    // plan's intent is a flat 850.
    return { points: RELATIVE_KEY_POINTS, steps, badge: 'Relative Key!' }
  }
  if (guessMode !== trueMode && (guessTonic - trueTonic) % 12 === 0) {
    return { points: Math.max(PARALLEL_KEY_POINTS, base), steps, badge: 'Right Tonic, Wrong Mode!' }
  }
  return { points: base, steps }
}

// ---------------------------------------------------------------- Tempo

export function scoreBpm(guessBpm: number, trueBpm: number): SkillScore {
  if (!(guessBpm > 0 && trueBpm > 0 && Number.isFinite(guessBpm) && Number.isFinite(trueBpm))) {
    return { points: 0 }
  }
  const pctErr = Math.abs(guessBpm - trueBpm) / trueBpm
  const base = Math.round(MAX_SKILL * Math.exp(-5 * pctErr))

  const octErr = Math.min(
    ...[0.5, 1, 2].map((m) => Math.abs(Math.log2(guessBpm / (trueBpm * m)))),
  )
  if (Math.abs(Math.log2(guessBpm / trueBpm)) > 0.7 && octErr < 0.08) {
    return {
      points: Math.round(750 * Math.exp(-5 * (2 ** octErr - 1))),
      badge: 'Half/Double-Time Pulse!',
    }
  }
  return { points: base }
}

// ---------------------------------------------------------------- Rhythm taps

export interface TapWindows {
  perfect: number
  good: number
  miss: number
}
export type TapGrade = 'perfect' | 'good' | 'loose' | 'miss'

export interface TapResult {
  targetMs: number
  /** Latency-corrected tap time, or null when nothing landed inside the miss window. */
  tapMs: number | null
  /** Tap minus target: negative = early, positive = late. */
  deltaMs: number | null
  grade: TapGrade
}

export interface RhythmScore extends SkillScore {
  taps: TapResult[]
  /** Latency-corrected taps that matched no target. */
  extraTapsMs: number[]
  windows: TapWindows
}

const TAP_CREDIT: Record<TapGrade, number> = { perfect: 1, good: 0.75, loose: 0.4, miss: 0 }

/** Tolerances shrink with the pattern's densest gap so a tap can't drift onto the next slot. */
export function tapWindows(minIoiMs: number): TapWindows {
  return {
    perfect: Math.min(45, 0.2 * minIoiMs),
    good: Math.min(90, 0.35 * minIoiMs),
    miss: Math.min(125, 0.45 * minIoiMs),
  }
}

export function scoreRhythmTaps(
  targetOnsetsMs: readonly number[],
  userTapsMs: readonly number[],
  latencyOffsetMs: number,
  minIoiMs: number,
): RhythmScore {
  const windows = tapWindows(minIoiMs)
  const taps = userTapsMs.map((t) => t - latencyOffsetMs).sort((a, b) => a - b)

  // Greedy: closest target/tap pairs first, each side used at most once.
  const pairs = targetOnsetsMs
    .flatMap((target, ti) => taps.map((tap, ui) => ({ ti, ui, delta: tap - target })))
    .filter((p) => Math.abs(p.delta) <= windows.miss)
    .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))
  const tapForTarget = new Map<number, number>()
  const usedTaps = new Set<number>()
  for (const { ti, ui } of pairs) {
    if (tapForTarget.has(ti) || usedTaps.has(ui)) continue
    tapForTarget.set(ti, ui)
    usedTaps.add(ui)
  }

  const results = targetOnsetsMs.map((targetMs, ti): TapResult => {
    const ui = tapForTarget.get(ti)
    if (ui === undefined) return { targetMs, tapMs: null, deltaMs: null, grade: 'miss' }
    const tapMs = taps[ui]!
    const deltaMs = tapMs - targetMs
    const abs = Math.abs(deltaMs)
    const grade = abs <= windows.perfect ? 'perfect' : abs <= windows.good ? 'good' : 'loose'
    return { targetMs, tapMs, deltaMs, grade }
  })

  const extraTapsMs = taps.filter((_, ui) => !usedTaps.has(ui))
  const credit = results.reduce((sum, r) => sum + TAP_CREDIT[r.grade], 0)
  // An extra tap counts like one more note you got wrong, so mashing never pays.
  const slots = targetOnsetsMs.length + extraTapsMs.length
  const points =
    targetOnsetsMs.length === 0 ? 0 : Math.round((MAX_SKILL * credit) / slots)
  return { points, taps: results, extraTapsMs, windows }
}

// ---------------------------------------------------------------- Note sequence

export interface SequenceScore extends SkillScore {
  /** Points earned per layer: contour max 300, endpoints max 200, exact max 500. */
  parts: { contour: number; endpoints: number; exact: number }
  noteCorrect: boolean[]
}

function matchRatio<T>(guess: readonly (T | undefined)[], truth: readonly T[]): number {
  const slots = Math.max(guess.length, truth.length)
  if (slots === 0) return 0
  return truth.filter((t, i) => guess[i] === t).length / slots
}

export function scoreSequence(
  guessDegrees: readonly Step[],
  trueDegrees: readonly Step[],
): SequenceScore {
  const noteCorrect = trueDegrees.map((t, i) => guessDegrees[i] === t)
  if (trueDegrees.length === 0 || guessDegrees.length === 0) {
    return { points: 0, parts: { contour: 0, endpoints: 0, exact: 0 }, noteCorrect }
  }
  const exactRatio = matchRatio(guessDegrees, trueDegrees)
  // A single note has no contour: let its exact match stand in for that layer.
  const contourRatio =
    trueDegrees.length === 1
      ? exactRatio
      : matchRatio(contourOf(guessDegrees), contourOf(trueDegrees))
  const start = guessDegrees[0] === trueDegrees[0] ? 100 : 0
  const end = guessDegrees.at(-1) === trueDegrees.at(-1) ? 100 : 0
  const parts = { contour: 300 * contourRatio, endpoints: start + end, exact: 500 * exactRatio }
  return {
    points: Math.round(parts.contour + parts.endpoints + parts.exact),
    parts,
    noteCorrect,
  }
}

/** Tier 0 asks only for the shape, so the shape is worth the full 1000. */
export function scoreContour(
  guess: readonly Direction[],
  truth: readonly Direction[],
): SkillScore & { correct: boolean[] } {
  return {
    points: Math.round(MAX_SKILL * matchRatio(guess, truth)),
    correct: truth.map((t, i) => guess[i] === t),
  }
}

// ---------------------------------------------------------------- Geography (Phase 3)

export function scoreGeoDistance(dKm: number): SkillScore {
  if (!(dKm >= 0)) return { points: 0 }
  if (dKm <= 25) return { points: MAX_SKILL }
  return { points: Math.round(MAX_SKILL * Math.exp((-10 * dKm) / 14916.862)) }
}

// ---------------------------------------------------------------- Rounds

/**
 * Scales whichever sub-skills a round tested up to 5000. With all five present this is
 * exactly their sum, so Phase 3's combined round needs no change.
 */
export function roundTotal(skillPoints: readonly number[]): number {
  if (skillPoints.length === 0) return 0
  const mean = skillPoints.reduce((a, b) => a + b, 0) / skillPoints.length
  return Math.round((MAX_ROUND / MAX_SKILL) * mean)
}

/** A guess made after feedback is worth a little less; the best attempt counts. */
export const attemptPoints = (points: number, attempt: number) =>
  Math.round(points * (1 - 0.1 * attempt))
