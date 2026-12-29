// Short wheel comparisons never use Tone's shared transport. Every oscillator
// has a hard stop on the audio clock, even if the tab stops drawing frames.
export function createChordPreview(context: AudioContext, output: AudioNode) {
  let cancel: (() => void) | undefined

  function stop() {
    cancel?.()
    cancel = undefined
  }

  function play(midi: readonly number[]) {
    stop()
    if (!midi.length || context.state !== 'running') return
    const start = context.currentTime
    const end = start + 1.2
    const envelope = context.createGain()
    const gate = context.createGain()
    envelope.connect(gate)
    gate.connect(output)
    const peak = 0.34 / midi.length
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(peak, start + 0.012)
    envelope.gain.exponentialRampToValueAtTime(peak * 0.48, start + 0.8)
    envelope.gain.linearRampToValueAtTime(0, end - 0.01)

    let remaining = midi.length
    const voices = midi.map(note => {
      const source = context.createOscillator()
      source.type = 'triangle'
      source.frequency.value = 440 * 2 ** ((note - 69) / 12)
      source.connect(envelope)
      source.onended = () => {
        source.disconnect()
        if (--remaining === 0) {
          envelope.disconnect()
          gate.disconnect()
          if (cancel === fade) cancel = undefined
        }
      }
      source.start(start)
      source.stop(end)
      return source
    })
    function fade() {
      const now = context.currentTime
      if (now >= end) return
      gate.gain.setValueAtTime(1, now)
      gate.gain.linearRampToValueAtTime(0, now + 0.012)
      for (const voice of voices) voice.stop(Math.min(end, now + 0.015))
    }
    cancel = fade
  }
  return { play, stop }
}
