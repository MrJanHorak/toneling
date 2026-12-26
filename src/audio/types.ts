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
}

/** What an adapter can be asked to play. Phase 1 uses `score`, Phase 2 adds `midi`. */
export type PlaybackSource =
  | { kind: 'score'; score: Score }
  | {
      kind: 'midi'
      data: ArrayBuffer
      stemChannels: Partial<Record<StemId, number[]>>
    }

export interface PlayOptions {
  onMarker?: (index: number) => void
}

export interface Playback {
  /** AudioContext time at which beat 0 sounds. */
  startTime: number
  /** Resolves true when the source played to the end, false when it was stopped. */
  done: Promise<boolean>
}

export type Chime = 'great' | 'okay' | 'miss'

/**
 * The only surface UI and quiz code may rely on. To add spessasynth_lib in Phase 2,
 * implement this over its worklet synth and pass its factory to AudioEngine.
 *
 * Rules: use the context and output you are given (never create another AudioContext),
 * schedule on the audio clock, and play one source at a time.
 */
export interface AudioAdapter {
  supports(kind: PlaybackSource['kind']): boolean
  /** Replaces whatever is playing. */
  play(source: PlaybackSource, options?: PlayOptions): Playback
  stop(): void
  setStemMuted(stem: StemId, muted: boolean): void
  /** Short UI sound, layered over any playback. */
  chime(kind: Chime): void
  dispose(): void
}

export type AdapterFactory = (context: AudioContext, output: AudioNode) => Promise<AudioAdapter>
