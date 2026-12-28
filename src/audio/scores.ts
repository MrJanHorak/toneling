import type { OddPrompt } from '../game/odd'
import type { KeyPrompt, RhythmPrompt, SequencePrompt } from '../game/prompts'
import { METER, onsetBeats } from '../game/rhythm'
import type { MeterFeel } from '../game/rhythm'
import { stepToMidi, tonicMidi } from '../game/theory'
import type { MusicalKey, Step } from '../game/theory'
import type { Score, ScoreEvent } from './types'

/** Every rhythm exercise counts in with four beats. */
export const COUNT_IN = 4

const CHORDS = {
  I: { steps: [1, 3, 5], bass: -6 },
  IV: { steps: [1, 4, 6], bass: -3 },
  V: { steps: [0, 2, 5], bass: -2 },
} as const satisfies Record<string, { steps: readonly Step[]; bass: Step }>

function chord(
  key: MusicalKey, name: keyof typeof CHORDS, beat: number, durationBeats: number,
): ScoreEvent[] {
  const { steps, bass } = CHORDS[name]
  const midi = steps.map((step) => {
    // Minor cadences raise the 7th: that leading tone is what pulls V home.
    const raise = key.mode === 'minor' && step === 0 ? 1 : 0
    return stepToMidi(step, key) + raise
  })
  return [
    { beat, durationBeats, voice: 'harmony', midi },
    { beat, durationBeats, voice: 'bass', midi: [stepToMidi(bass, key)] },
  ]
}

export function keyScore({ key, melody, bpm }: KeyPrompt, withCadence: boolean): Score {
  const start = withCadence ? 6 : 0
  const cadence = withCadence
    ? [
        ...chord(key, 'I', 0, 1),
        ...chord(key, 'IV', 1, 1),
        ...chord(key, 'V', 2, 1),
        ...chord(key, 'I', 3, 2),
      ]
    : []
  return {
    bpm,
    lengthBeats: start + 16,
    events: [
      ...cadence,
      ...melody.map(({ step, beat, durationBeats }): ScoreEvent => ({
        beat: start + beat, durationBeats, voice: 'melody', midi: [stepToMidi(step, key)],
      })),
    ],
  }
}

/** The tonic chord as bare notes, for auditions over a playing track. */
export const tonicChordNotes = (key: MusicalKey): number[] =>
  chord(key, 'I', 0, 1).flatMap((e) => e.midi)

/** What you hear when touching a key on the wheel. */
export const tonicChordScore = (key: MusicalKey): Score => ({
  bpm: 90,
  lengthBeats: 2,
  events: [
    ...chord(key, 'I', 0, 1.8),
    { beat: 0, durationBeats: 1.8, voice: 'melody', midi: [tonicMidi(key.tonic)], velocity: 0.6 },
  ],
})

/** Beats of tonic chord before a sequence starts. */
const ANCHOR = 4

export function sequenceScore(
  { key, melody, strong, bpm }: SequencePrompt,
  { skeleton = false, answer }: { skeleton?: boolean; answer?: readonly Step[] } = {},
): Score {
  const last = melody.at(-1)!
  const notes = melody
    .map((n, index) => ({ ...n, index, step: answer?.[index] ?? n.step }))
    .filter(({ index }) => !skeleton || strong[index])
  return {
    bpm,
    lengthBeats: ANCHOR + last.beat + last.durationBeats,
    events: [
      ...chord(key, 'I', 0, 3),
      ...notes.map(({ step, beat, durationBeats }): ScoreEvent => ({
        beat: ANCHOR + beat, durationBeats, voice: 'melody', midi: [stepToMidi(step, key)],
      })),
    ],
    markers: notes.map(({ beat, index }) => ({ beat: ANCHOR + beat, index })),
  }
}

export const droneScore = (key: MusicalKey): Score => ({
  bpm: 60,
  lengthBeats: 4,
  events: [
    {
      beat: 0, durationBeats: 3.8, voice: 'drone',
      midi: [tonicMidi(key.tonic) - 12, tonicMidi(key.tonic)],
    },
  ],
})

const noteScore = (midi: number): Score => ({
  bpm: 100,
  lengthBeats: 1,
  events: [{ beat: 0, durationBeats: 0.8, voice: 'melody', midi: [midi] }],
})
export const stepScore = (step: Step, key: MusicalKey) => noteScore(stepToMidi(step, key))

const CLICK = { accent: 88, beat: 81, sub: 76 }

function metronome(
  beats: number, beatsPerBar: number, feel: MeterFeel, velocity: (beat: number) => number,
): ScoreEvent[] {
  return Array.from({ length: beats }, (_, beat) => {
    const v = velocity(beat)
    const main: ScoreEvent = {
      beat, durationBeats: 0.1, voice: 'click', velocity: v,
      midi: [beat % beatsPerBar === 0 ? CLICK.accent : CLICK.beat],
    }
    // Soft eighths make the three-way split of 6/8 audible in the count-in.
    const subs: ScoreEvent[] =
      feel === 'compound' && beat < COUNT_IN
        ? [1, 2].map((third) => ({
            beat: beat + third / 3, durationBeats: 0.1, voice: 'click', midi: [CLICK.sub], velocity: v * 0.3,
          }))
        : []
    return [main, ...subs]
  }).flat()
}

/**
 * Count-in plus pattern. `withPattern: false` leaves room for the player to tap it. `hushed`
 * drops the clicks after the count-in, so a microphone hears only the player.
 */
export function rhythmScore(
  { pattern, onsets, bpm }: RhythmPrompt, { withPattern, hushed = false }: { withPattern: boolean; hushed?: boolean },
): Score {
  const beats = COUNT_IN + pattern.cells.length
  return {
    bpm,
    // A tapped take stays open one extra beat, so late (Bluetooth) taps still arrive.
    lengthBeats: beats + (withPattern ? 0.5 : 1),
    events: [
      ...metronome(beats, METER[pattern.feel].beatsPerBar, pattern.feel, (beat) =>
        beat < COUNT_IN ? 0.9 : 0.35,
      ).filter((e) => !hushed || e.beat < COUNT_IN),
      ...(withPattern
        ? onsets.map((beat): ScoreEvent => ({
            beat: COUNT_IN + beat, durationBeats: 0.1, voice: 'drums', midi: [57], velocity: 0.9,
          }))
        : []),
    ],
    // Negative while counting in, then 0, 1, 2… for the pattern's own beats.
    markers: Array.from({ length: beats }, (_, beat) => ({ beat, index: beat - COUNT_IN })),
  }
}

export const CALIBRATION = { bpm: 80, listenBeats: 4, tapBeats: 4 }

/** `hushed`: the second half is silent, for clapping into a microphone. */
export function calibrationScore({ hushed = false } = {}): Score {
  const { bpm, listenBeats, tapBeats } = CALIBRATION
  const beats = listenBeats + tapBeats
  return {
    bpm,
    lengthBeats: beats,
    events: metronome(hushed ? listenBeats : beats, 4, 'simple', () => 0.9),
    markers: Array.from({ length: beats }, (_, beat) => ({ beat, index: beat - listenBeats })),
  }
}

/** A bare pulse, for checking a tempo guess by ear. */
export function pulseScore(bpm: number): Score {
  const beats = bpm > 140 ? 8 : 4
  return { bpm, lengthBeats: beats, events: metronome(beats, 4, 'simple', () => 0.9) }
}

/** One of the five clips of Odd-Sound-Out. */
export function oddScore({ clips, bpm, lengths, rests }: OddPrompt, index: number): Score {
  const clip = clips[index]!
  switch (clip.kind) {
    case 'chord':
      return { bpm, lengthBeats: 2, events: chord(clip.key, 'I', 0, 1.8) }
    case 'rhythm': {
      const { feel, cells } = clip
      const beats = cells.length
      return {
        bpm,
        lengthBeats: beats + 0.5,
        events: [
          ...metronome(beats, METER[feel].beatsPerBar, feel, () => 0.35).filter((e) => e.velocity === 0.35),
          ...onsetBeats({ feel, bars: 1, cells: [...cells] }).map((beat): ScoreEvent => ({
            beat, durationBeats: 0.1, voice: 'drums', midi: [57], velocity: 0.9,
          })),
        ],
      }
    }
    case 'sound':
    case 'tune': {
      const { key, steps } = clip
      const durations = clip.kind === 'tune' ? lengths : undefined
      let end = 0
      const beats = steps.map((_, note) => {
        const beat = end
        end += (durations?.[note] ?? 1) + (rests?.[note] ?? 0)
        return beat
      })
      return {
        bpm,
        lengthBeats: durations ? end + 0.5 : steps.length + 1,
        events: steps.map((step, note) => ({
          beat: beats[note]!, durationBeats: durations?.[note] ?? (note === steps.length - 1 ? 1.8 : 1), voice: 'melody', midi: [stepToMidi(step, key)],
        })),
        // The rest of the band has nothing to play here.
        ...(clip.kind === 'sound' && { band: { bass: 'upright', harmony: 'nylon', melody: clip.lead } }),
      }
    }
  }
}
