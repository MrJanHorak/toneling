import type { Band } from '../content/band'
import type { StemId } from '../types/track'

/** Stems of a piece plus the helpers the game adds on top. */
export type Voice = StemId | 'click' | 'drone'

export interface ScoreEvent {
  beat: number
  durationBeats: number
  voice: Voice
  midi: readonly number[]
  /** 0..1, default 0.7 */
  velocity?: number
}

/** Fires on the audio clock when playback reaches `beat`, for visuals. */
export interface ScoreMarker {
  beat: number
  index: number
}

/**
 * Procedural music in beats. One beat is the felt pulse, so in 6/8 it is a dotted
 * quarter and `bpm` counts dotted quarters.
 */
export interface Score {
  bpm: number
  lengthBeats: number
  events: readonly ScoreEvent[]
  markers?: readonly ScoreMarker[]
  /** Set for tracks: stems play on SoundFont instruments, so load the band first. */
  band?: Band
  /** Repeats until stopped. */
  loop?: boolean
}

export interface PlayOptions {
  onMarker?: (index: number) => void
  /** Stems that start silent. They keep running, so unmuting joins mid-phrase. */
  muted?: readonly StemId[]
  /** Cents the melody starts out of tune. setMelodyDetune() moves it while it plays. */
  detune?: number
}

export interface Playback {
  /** AudioContext time at which beat 0 sounds. */
  startTime: number
  /** Resolves true when the source played to the end, false when it was stopped. */
  done: Promise<boolean>
}

export type Chime = 'great' | 'okay' | 'miss'

/**
 * The only surface UI and quiz code may rely on.
 *
 * Rules: use the context and output you are given (never create another AudioContext),
 * schedule on the audio clock, and play one score at a time.
 */
export interface AudioAdapter {
  /** Loads the sampled instruments. Needed before playing a score with a `band`. */
  loadBand(): Promise<void>
  /** Replaces whatever is playing. */
  play(score: Score, options?: PlayOptions): Playback
  stop(): void
  /** Fades a stem in or out while it plays. The next play() starts from its own `muted`. */
  setStemMuted(stem: StemId, muted: boolean): void
  /** Bends the melody, sounding notes included, against everything else. Up to ±1200 cents. */
  setMelodyDetune(cents: number): void
  /** Short UI sound, layered over any playback. */
  chime(kind: Chime): void
  /** A chord to compare with, layered over any playback. */
  audition(midi: readonly number[]): void
  dispose(): void
}

export type AdapterFactory = (context: AudioContext, output: AudioNode) => Promise<AudioAdapter>
