declare const difficultyBrand: unique symbol
/** 0 (gentlest) to 100. Only computeDifficulty() produces this type. */
export type DifficultyScore = number & { readonly [difficultyBrand]: true }

export interface DifficultyFeatures {
  /** Highest minus lowest melody note. 0 for unpitched material. */
  noteRangeSemitones: number
  /** Share of notes outside the key's scale, 0..1. */
  chromaticism: number
  /** Average note onsets per beat. */
  onsetsPerBeat: number
  bpm: number
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** Weighted blend of measurable features; each one saturates at a demanding value. */
export function computeDifficulty(f: DifficultyFeatures): DifficultyScore {
  const range = clamp01(f.noteRangeSemitones / 24)
  const chromatic = clamp01(f.chromaticism / 0.3)
  const density = clamp01((f.onsetsPerBeat - 0.5) / 3.5)
  const tempo = clamp01((f.bpm - 50) / 130)
  return Math.round(
    100 * (0.25 * range + 0.2 * chromatic + 0.35 * density + 0.2 * tempo),
  ) as DifficultyScore
}
