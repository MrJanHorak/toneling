import { useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { engine } from './engine'
import { NoteCatcher } from './pitch'

export const micSupported = () => typeof navigator.mediaDevices?.getUserMedia === 'function'

/**
 * The microphone for one round. It is off until the player turns it on, stays on from round to
 * round of the same mode, and closes as soon as no round is using it.
 */
export function useMicrophone() {
  const status = useSyncExternalStore(engine.subscribe, engine.getMicStatus)
  useEffect(() => engine.holdMic(), [])
  return {
    status,
    on: status === 'on',
    toggle: (on: boolean) => (on ? void engine.openMic() : engine.closeMic()),
  }
}

/** Reports claps as AudioContext times on the same clock as taps. */
export function useClaps(active: boolean, onClap: (audioTime: number) => void) {
  const report = useEffectEvent(onClap)
  useEffect(() => (active ? engine.listenForClaps((time) => report(time)) : undefined), [active])
}

/** Follows a singing voice: `onPitch` for every reading, `onNote` once a note has been held. */
export function useSinging(
  active: boolean,
  { onPitch, onNote }: { onPitch: (midi: number | null) => void; onNote: (midi: number) => void },
) {
  const pitch = useEffectEvent(onPitch)
  const note = useEffectEvent(onNote)
  useEffect(() => {
    if (!active) return
    const catcher = new NoteCatcher()
    let frame = 0
    let last = -Infinity
    const read = (now: number) => {
      frame = requestAnimationFrame(read)
      if (now - last < 30) return // 33 readings a second are plenty
      last = now
      const midi = engine.micPitch()
      pitch(midi)
      const held = catcher.push(midi, now / 1000)
      if (held !== null) note(held)
    }
    frame = requestAnimationFrame(read)
    return () => {
      cancelAnimationFrame(frame)
      pitch(null)
    }
  }, [active])
}
