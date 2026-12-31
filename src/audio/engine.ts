import type { Microphone } from './microphone';
import { createToneAdapter } from './toneAdapter';
import type { StemId } from '../types/track';
import type {
  AdapterFactory,
  AudioAdapter,
  Chime,
  Playback,
  PlayOptions,
  Score,
} from './types';

const VOLUME_KEY = 'toneling:volume';
const clampVolume = (v: number) =>
  Number.isFinite(v) ? Math.min(1.5, Math.max(0, v)) : 1;

function loadVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    return raw === null ? 1 : clampVolume(Number(raw));
  } catch {
    return 1;
  }
}

export type EngineStatus =
  /** No user gesture yet. */
  | 'locked'
  | 'loading'
  | 'ready'
  /** The OS or browser paused audio (phone call, tab switch). Needs another gesture. */
  | 'interrupted'
  | 'error';

export type MicStatus =
  | 'off'
  | 'asking'
  | 'on'
  /** The player or the browser said no. */
  | 'denied'
  /** No microphone, or it could not start. */
  | 'failed';

/** Tells browsers that care (iPhones) whether the app also listens. */
function setAudioSession(type: 'playback' | 'play-and-record') {
  const session = (navigator as { audioSession?: { type: string } })
    .audioSession;
  if (session) session.type = type;
}

/** Owns the app's one and only AudioContext, and the adapter that plays through it. */
export class AudioEngine {
  private context: AudioContext | null = null;
  private adapter: AudioAdapter | null = null;
  private adapterPromise: Promise<void> | null = null;
  private status: EngineStatus = 'locked';
  private listeners = new Set<() => void>();
  private mic: Microphone | null = null;
  private micStatus: MicStatus = 'off';
  private micHolders = 0;
  private micRequest = 0;
  private masterGain: GainNode | null = null;
  private volume = loadVolume();

  getVolume = () => this.volume;

  setVolume(next: number) {
    this.volume = clampVolume(next);
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      /* Storage is optional. */
    }
    if (this.masterGain && this.context) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.context.currentTime,
        0.02,
      );
    }
  }

  constructor(private readonly createAdapter: AdapterFactory) {}

  getStatus = () => this.status;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private setStatus(status: EngineStatus) {
    if (status === this.status) return;
    this.status = status;
    this.listeners.forEach((l) => l());
  }

  /** Call directly from a click, tap or key handler: iOS only accepts resume() in there. */
  async unlock(): Promise<void> {
    if (!this.context) {
      // Without this, the iPhone's ring/silent switch mutes Web Audio (iOS 17+).
      setAudioSession('playback');
      this.context = new AudioContext({ latencyHint: 'interactive' });
      this.context.addEventListener('statechange', this.onStateChange);
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    const { context } = this;
    // Before any await, so the call still counts as part of the gesture.
    const resumed = context.resume();
    if (!this.adapter) this.setStatus('loading');
    try {
      this.adapterPromise ??= this.loadAdapter(context);
      await Promise.all([resumed, this.adapterPromise]);
      this.setStatus(context.state === 'running' ? 'ready' : 'interrupted');
    } catch (error) {
      console.error('Audio could not start', error);
      this.adapterPromise = null;
      this.setStatus('error');
    }
  }

  private async loadAdapter(context: AudioContext) {
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.ratio.value = 4;
    compressor.connect(context.destination);

    const gain = context.createGain();
    gain.gain.value = this.volume;
    gain.connect(compressor);
    this.masterGain = gain;

    this.adapter = await this.createAdapter(context, gain);
  }

  private onStateChange = () => {
    if (!this.adapter || !this.context) return;
    if (this.context.state === 'running') this.setStatus('ready');
    else {
      this.stop();
      this.setStatus('interrupted');
    }
  };

  private onVisibility = () => {
    if (!document.hidden) return;
    this.stop();
    this.closeMic();
  };

  play(score: Score, options?: PlayOptions): Playback {
    if (!this.adapter) throw new Error('Audio is not unlocked yet');
    return this.adapter.play(score, options);
  }

  /** Fetches the SoundFont instruments (about 3 MB) the first time a mode needs them. */
  async loadBand(): Promise<void> {
    if (!this.adapter) throw new Error('Audio is not unlocked yet');
    await this.adapter.loadBand();
  }

  stop() {
    this.adapter?.stop();
  }

  setStemMuted(stem: StemId, muted: boolean) {
    this.adapter?.setStemMuted(stem, muted);
  }

  setMelodyDetune(cents: number) {
    this.adapter?.setMelodyDetune(cents);
  }

  audition(midi: readonly number[]) {
    this.adapter?.audition(midi);
  }

  chime(kind: Chime) {
    this.adapter?.chime(kind);
  }

  // ---------------------------------------------------------------- Microphone

  getMicStatus = () => this.micStatus;

  private setMicStatus(status: MicStatus) {
    this.micStatus = status;
    this.listeners.forEach((l) => l());
  }

  /** Asks for the microphone. Only ever called because the player switched it on. */
  async openMic(): Promise<void> {
    const { context } = this;
    if (!context || this.micStatus === 'on' || this.micStatus === 'asking')
      return;
    const request = ++this.micRequest;
    this.setMicStatus('asking');
    try {
      setAudioSession('play-and-record');
      const { openMicrophone } = await import('./microphone');
      const mic = await openMicrophone(context, () => {
        if (request === this.micRequest) this.closeMic();
      });
      // Switched off, or left the round, while the browser was asking.
      if (request !== this.micRequest || this.getMicStatus() !== 'asking')
        return mic.close();
      this.mic = mic;
      this.setMicStatus('on');
    } catch (error) {
      if (request !== this.micRequest) return;
      setAudioSession('playback');
      const refused =
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      if (!refused) console.error('Microphone could not start', error);
      if (this.getMicStatus() === 'asking')
        this.setMicStatus(refused ? 'denied' : 'failed');
    }
  }

  closeMic() {
    this.micRequest++;
    if (this.micStatus === 'off') return;
    this.mic?.close();
    this.mic = null;
    setAudioSession('playback');
    this.setMicStatus('off');
  }

  /**
   * Keeps the microphone available until the returned function is called. The check waits for
   * the current update to finish, so moving on to the next round doesn't ask again.
   */
  holdMic(): () => void {
    this.micHolders++;
    return () => {
      this.micHolders--;
      queueMicrotask(() => {
        if (this.micHolders === 0) this.closeMic();
      });
    };
  }

  /** Clap times are moved back by the delays the browser knows, like audioTimeAt() for taps. */
  listenForClaps(listener: (audioTime: number) => void): () => void {
    const { mic, context } = this;
    if (!mic || !context) return () => {};
    mic.onClap = (time) =>
      listener(
        time -
          mic.latency -
          (context.outputLatency || context.baseLatency || 0),
      );
    return () => void (mic.onClap = null);
  }

  micPitch(): number | null {
    return this.mic?.pitch() ?? null;
  }

  /**
   * Converts a DOM event's timeStamp to the AudioContext time that was leaving the speaker
   * at that moment, so taps and notes share one clock. Latency the browser can't see
   * (mostly Bluetooth) is what calibration measures.
   */
  audioTimeAt(eventTimeStamp: number): number {
    const context = this.context;
    if (!context) return 0;
    const now = performance.now();
    const reported = context.outputLatency || context.baseLatency || 0;
    const fallback =
      context.currentTime - reported - (now - eventTimeStamp) / 1000;

    const stamp = context.getOutputTimestamp?.();
    if (!stamp?.contextTime || !stamp.performanceTime) return fallback;
    const precise =
      stamp.contextTime + (eventTimeStamp - stamp.performanceTime) / 1000;
    // Some browsers return stale or zeroed stamps; don't trust one that disagrees wildly.
    return Math.abs(precise - fallback) < 0.5 ? precise : fallback;
  }

  async dispose() {
    this.closeMic();
    this.adapter?.dispose();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.context?.removeEventListener('statechange', this.onStateChange);
    await this.context?.close();
    this.adapter = this.adapterPromise = this.context = null;
    this.setStatus('locked');
  }
}

export const engine = new AudioEngine(createToneAdapter);

// A hot-reloaded module would otherwise leave the old context running next to the new one.
import.meta.hot?.dispose(() => void engine.dispose());
