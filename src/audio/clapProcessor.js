// Runs in the audio thread, so a clap is timed by its samples and not by a busy page.
// Plain JavaScript, because the browser loads this file into the AudioWorklet as it is.

/** Claps closer together than this are one clap with its echo. */
const REFRACTORY_S = 0.09
/** Quieter peaks than this are never a clap. */
const FLOOR = 0.03
/** How far a clap must stick out of the recent background. */
const RATIO = 5

export class OnsetDetector {
  constructor(sampleRate) {
    this.sampleRate = sampleRate
    // A clap is mostly above 1 kHz, a voice, a hum or a bump against the table mostly below.
    this.highPass = Math.exp((-2 * Math.PI * 1500) / sampleRate)
    this.fastDecay = Math.exp(-1 / (0.004 * sampleRate))
    this.slowRate = 1 - Math.exp(-1 / (0.15 * sampleRate))
    this.lastIn = 0
    this.lastOut = 0
    this.fast = 0
    this.slow = 0
    this.quietUntil = 0
  }

  /** Returns the frames, counted like `firstFrame`, at which claps start in this block. */
  process(samples, firstFrame) {
    const onsets = []
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i]
      this.lastOut = this.highPass * (this.lastOut + x - this.lastIn)
      this.lastIn = x
      this.fast = Math.max(Math.abs(this.lastOut), this.fast * this.fastDecay)
      const frame = firstFrame + i
      if (frame >= this.quietUntil && this.fast > FLOOR && this.fast > RATIO * this.slow) {
        onsets.push(frame)
        this.quietUntil = frame + REFRACTORY_S * this.sampleRate
      }
      this.slow += (this.fast - this.slow) * this.slowRate
    }
    return onsets
  }
}

if (typeof registerProcessor === 'function') {
  registerProcessor(
    'toneling-claps',
    class extends AudioWorkletProcessor {
      constructor() {
        super()
        this.detector = new OnsetDetector(sampleRate)
      }
      process(inputs) {
        const samples = inputs[0][0]
        if (samples) {
          for (const frame of this.detector.process(samples, currentFrame)) {
            this.port.postMessage(frame / sampleRate)
          }
        }
        return true
      }
    },
  )
}
