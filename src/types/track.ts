import type { DifficultyScore } from '../game/difficulty'

export type StemId = 'drums' | 'bass' | 'harmony' | 'melody'

export type TrackLicense =
  | 'CC0-1.0'
  | 'CC-BY-4.0'
  | 'CC-BY-SA-4.0'
  | 'PD'
  | 'Procedural'
  | 'Open-Site-Verified'

/** Keeps autocomplete for the known modes while allowing any other string. */
export type TrackMode =
  | 'major'
  | 'minor'
  | 'dorian'
  | 'mixolydian'
  | 'pentatonic'
  | (string & {})

/** One audited, playable track. src/content/catalog.ts makes these. */
export interface TrackManifestItem {
  id: string
  title: string
  composerOrTradition: string
  /** Where the source places the tune. ISO-3166-1 alpha-2, uppercase (e.g. "IE"). The only key used to match countries. */
  originCountryIso: string
  /** Display text only: never compare against it. */
  regionLabel: string
  lat: number
  lng: number
  genreTags: string[]
  /** 0 = C … 11 = B */
  keyTonic: number
  mode: TrackMode
  bpm: number
  /** e.g. "4/4", "6/8", "7/8" */
  meter: string
  /** Branded: only computeDifficulty() can make one, so it can't be hard-coded. */
  difficultyScore: DifficultyScore
  /** MIDI channels (0-15) belonging to each stem. */
  stemChannels: Partial<Record<StemId, number[]>>
  license: TrackLicense
  attribution: string
  sourceUrl: string
  midiPath?: string
}
