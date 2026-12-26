import { WorkletSynthesizer } from 'spessasynth_lib'
import processorUrl from 'spessasynth_lib/dist/spessasynth_processor.min.js?url'
import bankUrl from '../assets/band.sf3?url'
import { DRUM_NOTES, INSTRUMENTS, STEMS, STEM_CHANNEL } from '../content/band'
import type { Band } from '../content/band'
import type { StemId } from '../types/track'

export interface BandPlayer {
  setBand(band: Band): void
  noteOn(stem: StemId, midi: readonly number[], velocity: number, time: number): void
  noteOff(stem: StemId, midi: readonly number[], time: number): void
  setMuted(stem: StemId, muted: boolean, time: number): void
  setMelodyDetune(cents: number): void
  /** Cuts every note at `time`, including ones queued before it. */
  silence(time: number): void
  dispose(): void
}

const ALL_SOUND_OFF = 120
/** Semitones the melody's 14-bit pitch wheel reaches either way. */
const BEND_RANGE = 12

/** Loudness balance between the stems. */
const LEVELS: Record<StemId, number> = { drums: 2.3, bass: 1.35, harmony: 2, melody: 2.5 }

/**
 * Plays every sample once with the gains closed. Samples are decoded on first use, inside the
 * audio thread, and doing that during a round would make it stutter.
 */
async function warmUp(synth: WorkletSynthesizer, context: AudioContext) {
  let time = context.currentTime + 0.05
  const touch = (channel: number, note: number) => {
    synth.noteOn(channel, note, 100, { time })
    synth.controllerChange(channel, ALL_SOUND_OFF, 0, { time: time + 0.005 })
    time += 0.006
  }
  for (const [stem, low, high] of [['bass', 28, 56], ['harmony', 44, 78], ['melody', 52, 89]] as const) {
    const programs = Object.values(INSTRUMENTS).filter((i) => i.stem === stem)
    for (const { program } of programs) {
      synth.programChange(STEM_CHANNEL[stem], program, { time })
      for (let note = low; note <= high; note += 3) touch(STEM_CHANNEL[stem], note)
    }
  }
  for (const note of DRUM_NOTES) touch(STEM_CHANNEL.drums, note)
  // The context's own clock tells when the last one has been rendered.
  const clock = context.createConstantSource()
  clock.start()
  clock.stop(time + 0.05)
  await new Promise((resolve) => (clock.onended = resolve))
}

/**
 * SoundFont instruments in an AudioWorklet. Each stem leaves the synth on its own output and
 * passes its own gain. Muting only moves that gain: the notes keep running underneath, so a
 * stem can join in the middle of a phrase without a click.
 */
export async function createBandPlayer(
  context: AudioContext,
  connect: (node: AudioNode) => void,
): Promise<BandPlayer> {
  // Browsers only offer AudioWorklet on https and localhost.
  if (!context.audioWorklet) throw new Error('AudioWorklet needs a secure (https) page')
  const [bank] = await Promise.all([
    fetch(bankUrl).then((response) => {
      if (!response.ok) throw new Error(`SoundFont request failed: ${response.status}`)
      return response.arrayBuffer()
    }),
    context.audioWorklet.addModule(processorUrl),
  ])
  const synth = new WorkletSynthesizer(context)
  await synth.isReady
  await synth.soundBankManager.addSoundBank(bank, 'band')
  // Stems are taken from the dry channel outputs, so the built-in effects would be wasted work.
  synth.setSystemParameter('effectsEnabled', false)

  const gains = {} as Record<StemId, GainNode>
  for (const stem of STEMS) {
    const gain = context.createGain()
    gain.gain.value = 0
    synth.connectChannel(gain, STEM_CHANNEL[stem])
    connect(gain)
    gains[stem] = gain
  }
  await warmUp(synth, context)
  synth.pitchWheelRange(STEM_CHANNEL.melody, BEND_RANGE)

  return {
    setBand(band) {
      for (const stem of ['bass', 'harmony', 'melody'] as const) {
        synth.programChange(STEM_CHANNEL[stem], INSTRUMENTS[band[stem]].program)
      }
    },
    noteOn(stem, midi, velocity, time) {
      const v = Math.max(1, Math.round(velocity * 127))
      for (const note of midi) synth.noteOn(STEM_CHANNEL[stem], note, v, { time })
    },
    noteOff(stem, midi, time) {
      for (const note of midi) synth.noteOff(STEM_CHANNEL[stem], note, { time })
    },
    setMuted(stem, muted, time) {
      gains[stem].gain.setTargetAtTime(muted ? 0 : LEVELS[stem], time, 0.015)
    },
    setMelodyDetune(cents) {
      const wheel = 8192 + Math.round((cents / (BEND_RANGE * 100)) * 8192)
      synth.pitchWheel(STEM_CHANNEL.melody, Math.min(16383, Math.max(0, wheel)))
    },
    silence(time) {
      for (const stem of STEMS) synth.controllerChange(STEM_CHANNEL[stem], ALL_SOUND_OFF, 0, { time })
    },
    dispose() {
      synth.destroy()
      for (const gain of Object.values(gains)) gain.disconnect()
    },
  }
}
