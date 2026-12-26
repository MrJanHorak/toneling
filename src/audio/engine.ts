import { createToneAdapter } from './toneAdapter'
import type { StemId } from '../types/track'
import type { AdapterFactory, AudioAdapter, Chime, Playback, PlayOptions, Score } from './types'

export type EngineStatus =
  /** No user gesture yet. */
  | 'locked'
  | 'loading'
  | 'ready'
  /** The OS or browser paused audio (phone call, tab switch). Needs another gesture. */
  | 'interrupted'
  | 'error'

/** Owns the app's one and only AudioContext, and the adapter that plays through it. */
export class AudioEngine {
  private context: AudioContext | null = null
  private adapter: AudioAdapter | null = null
  private adapterPromise: Promise<void> | null = null
  private status: EngineStatus = 'locked'
  private listeners = new Set<() => void>()

  constructor(private readonly createAdapter: AdapterFactory) {}

  getStatus = () => this.status
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  private setStatus(status: EngineStatus) {
    if (status === this.status) return
    this.status = status
    this.listeners.forEach((l) => l())
  }

  /** Call directly from a click, tap or key handler: iOS only accepts resume() in there. */
  async unlock(): Promise<void> {
    if (!this.context) {
      // Without this, the iPhone's ring/silent switch mutes Web Audio (iOS 17+).
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'playback'
      this.context = new AudioContext({ latencyHint: 'interactive' })
      this.context.addEventListener('statechange', this.onStateChange)
      document.addEventListener('visibilitychange', this.onVisibility)
    }
    const { context } = this
    // Before any await, so the call still counts as part of the gesture.
    const resumed = context.resume()
    if (!this.adapter) this.setStatus('loading')
    try {
      this.adapterPromise ??= this.loadAdapter(context)
      await Promise.all([resumed, this.adapterPromise])
      this.setStatus(context.state === 'running' ? 'ready' : 'interrupted')
    } catch (error) {
      console.error('Audio could not start', error)
      this.adapterPromise = null
      this.setStatus('error')
    }
  }

  private async loadAdapter(context: AudioContext) {
    const master = context.createDynamicsCompressor()
    master.threshold.value = -12
    master.ratio.value = 4
    master.connect(context.destination)
    this.adapter = await this.createAdapter(context, master)
  }

  private onStateChange = () => {
    if (!this.adapter || !this.context) return
    if (this.context.state === 'running') this.setStatus('ready')
    else {
      this.stop()
      this.setStatus('interrupted')
    }
  }

  private onVisibility = () => {
    if (document.hidden) this.stop()
  }

  play(score: Score, options?: PlayOptions): Playback {
    if (!this.adapter) throw new Error('Audio is not unlocked yet')
    return this.adapter.play(score, options)
  }

  /** Fetches the SoundFont instruments (about 3 MB) the first time a mode needs them. */
  async loadBand(): Promise<void> {
    if (!this.adapter) throw new Error('Audio is not unlocked yet')
    await this.adapter.loadBand()
  }

  stop() {
    this.adapter?.stop()
  }

  setStemMuted(stem: StemId, muted: boolean) {
    this.adapter?.setStemMuted(stem, muted)
  }

  setMelodyDetune(cents: number) {
    this.adapter?.setMelodyDetune(cents)
  }

  audition(midi: readonly number[]) {
    this.adapter?.audition(midi)
  }

  chime(kind: Chime) {
    this.adapter?.chime(kind)
  }

  /**
   * Converts a DOM event's timeStamp to the AudioContext time that was leaving the speaker
   * at that moment, so taps and notes share one clock. Latency the browser can't see
   * (mostly Bluetooth) is what calibration measures.
   */
  audioTimeAt(eventTimeStamp: number): number {
    const context = this.context
    if (!context) return 0
    const now = performance.now()
    const reported = context.outputLatency || context.baseLatency || 0
    const fallback = context.currentTime - reported - (now - eventTimeStamp) / 1000

    const stamp = context.getOutputTimestamp?.()
    if (!stamp?.contextTime || !stamp.performanceTime) return fallback
    const precise = stamp.contextTime + (eventTimeStamp - stamp.performanceTime) / 1000
    // Some browsers return stale or zeroed stamps; don't trust one that disagrees wildly.
    return Math.abs(precise - fallback) < 0.5 ? precise : fallback
  }

  async dispose() {
    this.adapter?.dispose()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.context?.removeEventListener('statechange', this.onStateChange)
    await this.context?.close()
    this.adapter = this.adapterPromise = this.context = null
    this.setStatus('locked')
  }
}

export const engine = new AudioEngine(createToneAdapter)

// A hot-reloaded module would otherwise leave the old context running next to the new one.
import.meta.hot?.dispose(() => void engine.dispose())
