import processorUrl from './clapProcessor.js?url&no-inline'
import { detectPitch, hzToMidi } from './pitch'

export interface Microphone {
  /** Calls back with the AudioContext time at which each clap reached the microphone. */
  onClap: ((time: number) => void) | null
  /** The pitch sounding right now as a fractional MIDI number, or null. */
  pitch(): number | null
  /** Delay the device reports for its input, in seconds. */
  latency: number
  close(): void
}

/**
 * Listens on the app's own AudioContext. Sound is analysed on the spot: it is never recorded,
 * stored, sent anywhere or played back.
 */
export async function openMicrophone(context: AudioContext, onLost: () => void): Promise<Microphone> {
  // The usual call-quality filters would swallow claps and bend sung notes.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  })
  const close = () => stream.getTracks().forEach((t) => t.stop())
  let source: MediaStreamAudioSourceNode | undefined
  let claps: AudioWorkletNode | undefined
  try {
    await context.audioWorklet.addModule(processorUrl)
    source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    claps = new AudioWorkletNode(context, 'toneling-claps', { numberOfInputs: 1, numberOfOutputs: 0 })
    const input = source
    const detector = claps
    source.connect(analyser)
    source.connect(claps)

    const samples = new Float32Array(analyser.fftSize)
    const [track] = stream.getAudioTracks()
    const reported = (track?.getSettings() as { latency?: number } | undefined)?.latency
    const microphone: Microphone = {
      onClap: null,
      latency: typeof reported === 'number' && reported < 0.5 ? reported : 0.01,
      pitch() {
        analyser.getFloatTimeDomainData(samples)
        const hz = detectPitch(samples, context.sampleRate)
        return hz === null ? null : hzToMidi(hz)
      },
      close() {
        track?.removeEventListener('ended', onLost)
        detector.port.onmessage = null
        input.disconnect()
        close()
      },
    }
    claps.port.onmessage = (e: MessageEvent<number>) => microphone.onClap?.(e.data)
    track?.addEventListener('ended', onLost) // unplugged, or permission withdrawn
    return microphone
  } catch (error) {
    if (claps) claps.port.onmessage = null
    source?.disconnect()
    close()
    throw error
  }
}
