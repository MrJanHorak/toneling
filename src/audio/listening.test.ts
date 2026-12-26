import { describe, expect, it } from 'vitest'
import { createRng } from '../game/rng'
import { sungStep } from '../game/singing'
import { OnsetDetector } from './clapProcessor'
import { NoteCatcher, detectPitch, hzToMidi } from './pitch'

const RATE = 48_000
const BLOCK = 128

/** A room with a hum and hiss, and claps: noise bursts that die away in 30 ms, plus an echo. */
function room(seconds: number, claps: readonly number[], loudness = 0.5) {
  const rng = createRng('room')
  const out = Float32Array.from({ length: seconds * RATE }, (_, i) =>
    0.05 * Math.sin((2 * Math.PI * 100 * i) / RATE) + 0.003 * (rng.next() * 2 - 1))
  for (const at of claps) for (const [delay, level] of [[0, loudness], [0.03, loudness * 0.3]] as const) {
    const start = Math.round((at + delay) * RATE)
    for (let i = 0; i < 0.12 * RATE && start + i < out.length; i++) {
      out[start + i]! += level * Math.exp(-i / (0.03 * RATE)) * (rng.next() * 2 - 1)
    }
  }
  return out
}

function onsets(samples: Float32Array) {
  const detector = new OnsetDetector(RATE)
  const found: number[] = []
  for (let i = 0; i < samples.length; i += BLOCK) found.push(...detector.process(samples.subarray(i, i + BLOCK), i))
  return found.map((frame) => frame / RATE)
}

describe('clap detection', () => {
  it.each([0.15, 0.5, 0.95])('times every clap within 3 ms and hears no echoes (loudness %f)', (loudness) => {
    const claps = [0.5, 1, 1.15, 1.3, 1.45, 2, 2.6]
    const found = onsets(room(3, claps, loudness))
    expect(found).toHaveLength(claps.length)
    found.forEach((t, i) => expect(Math.abs(t - claps[i]!)).toBeLessThan(0.003))
  })

  it('ignores hum, hiss and a voice', () => {
    expect(onsets(room(3, []))).toEqual([])
    const voice = tone(220, 2, 0.3)
    expect(onsets(voice).filter((t) => t > 0.1)).toEqual([])
  })
})

/** A voice-like sound: strong overtones and optional vibrato. */
function tone(hz: number, seconds: number, level = 0.2, vibratoCents = 0) {
  let phase = 0
  return Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => {
    phase += (2 * Math.PI * hz * 2 ** ((vibratoCents * Math.sin((2 * Math.PI * 5.5 * i) / RATE)) / 1200)) / RATE
    return level * (0.6 * Math.sin(phase) + 0.9 * Math.sin(2 * phase) + 0.5 * Math.sin(3 * phase) + 0.2 * Math.sin(5 * phase))
  })
}
const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

describe('pitch detection', () => {
  it('finds the note, not an octave of it, from bass to soprano', () => {
    for (let midi = 41; midi <= 83; midi += 0.7) {
      const hz = detectPitch(tone(midiToHz(midi), 2048 / RATE), RATE)
      expect(hz, `midi ${midi}`).not.toBeNull()
      expect(Math.abs(hzToMidi(hz!) - midi) * 100).toBeLessThan(5)
    }
  })

  it('stays silent for silence and noise', () => {
    expect(detectPitch(new Float32Array(2048), RATE)).toBeNull()
    const rng = createRng('hiss')
    expect(detectPitch(Float32Array.from({ length: 2048 }, () => 0.3 * (rng.next() * 2 - 1)), RATE)).toBeNull()
  })

  it('catches each held note once, through vibrato', () => {
    const song = [[60, 0.6], [null, 0.2], [60, 0.5], [64, 0.6], [67, 0.12], [65, 0.5]] as const
    const parts = song.map(([midi, s]) => midi === null ? new Float32Array(s * RATE) : tone(midiToHz(midi), s, 0.2, 35))
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
    parts.reduce((at, p) => (all.set(p, at), at + p.length), 0)
    const catcher = new NoteCatcher()
    const caught: number[] = []
    for (let t = 2048; t < all.length; t += RATE / 33) {
      const hz = detectPitch(all.subarray(Math.floor(t) - 2048, Math.floor(t)), RATE)
      const note = catcher.push(hz && hzToMidi(hz), t / RATE)
      if (note !== null) caught.push(Math.round(note))
    }
    expect(caught).toEqual([60, 60, 64, 65]) // the 0.12 s note was only touched
  })
})

describe('sungStep', () => {
  const key = { tonic: 0, mode: 'major' as const } // C4 = 60
  const scale = [1, 2, 3, 4, 5, 6, 7, 8]

  it('accepts any octave', () => {
    expect(sungStep(64.2, key, scale)).toEqual({ step: 3, cents: 20, octave: 0 })
    expect(sungStep(39.9, key, [1, 3, 5])).toEqual({ step: 3, cents: -10, octave: -2 })
  })

  it('tells low do from high do once it knows the voice', () => {
    expect(sungStep(48, key, scale)).toMatchObject({ step: 1, octave: -1 })
    expect(sungStep(60, key, scale, -1)).toMatchObject({ step: 8, octave: -1 })
    // Changing register starts afresh.
    expect(sungStep(81, key, scale, -1)).toMatchObject({ step: 6, octave: 1 })
  })
})
