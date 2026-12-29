import { createChordPreview } from './chordPreview'
import { STEMS } from '../content/band'
import type { StemId } from '../types/track'
import type { BandPlayer } from './bandPlayer'
import type { AdapterFactory, Chime, Playback, PlayOptions, Score, ScoreEvent, Voice } from './types'

/** Gap between pressing play and beat 0. Must exceed Tone's 100 ms scheduling lookahead. */
const START_DELAY = 0.2

const CHIMES: Record<Chime, readonly number[]> = {
  great: [76, 79, 84],
  okay: [72, 76],
  miss: [64, 60],
}

/**
 * Plays every score on Tone's Transport. Notes are Transport events placed on exact ticks,
 * and every trigger uses the audio time the Transport hands back. Clicks, prompts and
 * chimes use Tone synths; the stems of a score with a `band` go to the SoundFont.
 */
export const createToneAdapter: AdapterFactory = async (context, output) => {
  // Importing "tone" builds a second AudioContext unless one is registered first,
  // hence this order and the deep imports.
  const [{ setContext }, { Context }] = await Promise.all([
    import('tone/build/esm/core/Global.js'),
    import('tone/build/esm/core/context/Context.js'),
  ])
  const toneContext = new Context(context)
  setContext(toneContext)
  const Tone = await import('tone')

  const preview = createChordPreview(context, output)
  const transport = Tone.getTransport()
  const draw = Tone.getDraw()
  // By default Draw drops callbacks over 250 ms late, which would lose the end-of-playback signal.
  draw.expiration = Infinity

  // stem gains → playback bus → output. The bus fades on stop, so nothing clicks.
  const bus = new Tone.Gain(1)
  bus.connect(output)
  const channel = (level: number) => new Tone.Gain(level).connect(bus)
  const levels: Record<Voice, number> = {
    melody: 0.5, harmony: 0.26, bass: 0.4, drums: 0.75, click: 0.35, drone: 0.3,
  }
  const gains = Object.fromEntries(
    Object.entries(levels).map(([voice, level]) => [voice, channel(level)]),
  ) as Record<Voice, ReturnType<typeof channel>>

  // Every tone has upper partials, because phone speakers drop most of what's under 300 Hz.
  const melody = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 2,
    modulationIndex: 1.4,
    envelope: { attack: 0.006, decay: 0.9, sustain: 0.12, release: 0.35 },
    modulationEnvelope: { attack: 0.004, decay: 0.25, sustain: 0.1, release: 0.3 },
  }).connect(gains.melody)
  const harmony = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.015, decay: 1.2, sustain: 0.35, release: 0.5 },
  }).connect(gains.harmony)
  const bass = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'custom', partials: [1, 0.6, 0.35, 0.2, 0.1] },
    envelope: { attack: 0.01, decay: 0.8, sustain: 0.3, release: 0.3 },
  }).connect(gains.bass)
  const drone = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'custom', partials: [1, 0.5, 0.33, 0.12, 0.08] },
    envelope: { attack: 0.12, decay: 0.2, sustain: 0.9, release: 0.6 },
  }).connect(gains.drone)
  const drums = new Tone.MembraneSynth({
    pitchDecay: 0.018,
    octaves: 2.5,
    envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 },
  }).connect(gains.drums)
  const click = new Tone.Synth({
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.01 },
  }).connect(gains.click)
  const chimeSynth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'sine' },
    envelope: { attack: 0.004, decay: 0.3, sustain: 0, release: 0.2 },
  })
  chimeSynth.volume.value = -14
  chimeSynth.connect(output)

  let bandPlayer: BandPlayer | null = null
  let bandLoading: Promise<void> | null = null

  const poly = { melody, harmony, bass, drone }
  const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

  /**
   * Releases are Transport events too, rather than triggerAttackRelease, so stop() cancels
   * them. Otherwise an old release could cut off the same pitch in the next playback.
   */
  function scheduleEvent(event: ScoreEvent, ticks: (beat: number) => string, band: BandPlayer | null) {
    const { voice, beat, durationBeats, midi, velocity = 0.7 } = event
    const start = ticks(beat)
    if (band && voice !== 'click' && voice !== 'drone') {
      transport.schedule((t) => band.noteOn(voice, midi, velocity, t), start)
      transport.schedule((t) => band.noteOff(voice, midi, t), ticks(beat + durationBeats * 0.92))
      return
    }
    if (voice === 'drums' || voice === 'click') {
      const synth = voice === 'drums' ? drums : click
      const seconds = voice === 'drums' ? 0.05 : 0.03
      transport.schedule((t) => synth.triggerAttackRelease(hz(midi[0]!), seconds, t, velocity), start)
      return
    }
    const synth = poly[voice]
    const notes = midi.map(hz)
    transport.schedule((t) => synth.triggerAttack(notes, t, velocity), start)
    // Stop just short of the next note so repeated pitches re-attack.
    transport.schedule((t) => synth.triggerRelease(notes, t), ticks(beat + durationBeats * 0.92))
  }

  let finish: ((completed: boolean) => void) | null = null
  let startTime = 0
  let stoppedAt = 0

  function stop() {
    preview.stop()
    if (!finish) return
    const resolve = finish
    finish = null
    const now = context.currentTime
    // Stopping during the start delay must land after the pending start, or it still runs.
    stoppedAt = Math.max(now, startTime + 0.005)
    transport.stop(stoppedAt)
    transport.cancel(0)
    draw.cancel(0)
    bus.gain.cancelScheduledValues(now)
    bus.gain.setTargetAtTime(0, now, 0.012)
    // Notes already inside the lookahead still start, so release just after it.
    const silence = now + toneContext.lookAhead + 0.01
    for (const synth of Object.values(poly)) synth.releaseAll(silence)
    bandPlayer?.silence(silence)
    resolve(false)
  }

  function setStemMuted(stem: StemId, muted: boolean, time = context.currentTime) {
    gains[stem].gain.setTargetAtTime(muted ? 0 : levels[stem], time, 0.015)
    bandPlayer?.setMuted(stem, muted, time)
  }

  function setMelodyDetune(cents: number) {
    melody.set({ detune: cents })
    bandPlayer?.setMelodyDetune(cents)
  }

  function play(score: Score, { onMarker, muted = [], detune = 0 }: PlayOptions = {}): Playback {
    if (score.band && !bandPlayer) throw new Error('Call loadBand() before playing a track')
    stop()
    startTime = Math.max(context.currentTime + START_DELAY, stoppedAt + 0.02)
    transport.bpm.value = score.bpm
    const ticks = (beat: number) => `${Math.round(beat * transport.PPQ)}i`

    transport.loop = score.loop ?? false
    transport.loopStart = 0
    transport.loopEnd = ticks(score.lengthBeats)
    if (score.band) bandPlayer!.setBand(score.band)
    for (const stem of STEMS) setStemMuted(stem, muted.includes(stem))
    setMelodyDetune(detune)
    for (const event of score.events) scheduleEvent(event, ticks, score.band ? bandPlayer : null)
    if (onMarker) {
      for (const { beat, index } of score.markers ?? []) {
        transport.schedule((time) => draw.schedule(() => onMarker(index), time), ticks(beat))
      }
    }

    const done = new Promise<boolean>((resolve) => {
      finish = resolve
      if (score.loop) return
      transport.schedule((time) => {
        draw.schedule(() => {
          if (finish !== resolve) return
          finish = null
          stoppedAt = Math.max(context.currentTime, time) + 0.005
          transport.stop(stoppedAt)
          transport.cancel(0)
          // A missed release must not leave a sustained voice behind after playback.
          for (const synth of Object.values(poly)) synth.releaseAll(stoppedAt)
          resolve(true)
        }, time)
      }, ticks(score.lengthBeats))
    })

    // Open the bus only after the lookahead leftovers of the previous source are gone.
    // Don't cancel here: that would also remove the fade stop() has just scheduled.
    bus.gain.setValueAtTime(0, startTime - 0.02)
    bus.gain.setValueAtTime(1, startTime - 0.005)
    transport.start(startTime, 0)
    return { startTime, done }
  }

  return {
    loadBand() {
      bandLoading ??= import('./bandPlayer')
        .then(({ createBandPlayer }) => createBandPlayer(context, (node) => Tone.connect(node, bus)))
        .then((player) => void (bandPlayer = player))
        .catch((error: unknown) => {
          bandLoading = null // so the next visit can retry
          throw error
        })
      return bandLoading
    },
    play,
    stop,
    setStemMuted: (stem, muted) => setStemMuted(stem, muted),
    setMelodyDetune,
    chime(kind) {
      const now = context.currentTime + 0.02
      CHIMES[kind].forEach((midi, i) =>
        chimeSynth.triggerAttackRelease(hz(midi), 0.15, now + i * 0.09, 0.6),
      )
    },
    audition: preview.play,
    dispose() {
      stop()
      bandPlayer?.dispose()
      for (const node of [...Object.values(poly), drums, click, chimeSynth]) node.dispose()
      for (const gain of Object.values(gains)) gain.dispose()
      bus.dispose()
    },
  }
}
