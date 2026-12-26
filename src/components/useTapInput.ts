import { useEffect, useEffectEvent } from 'react'
import type { PointerEvent } from 'react'
import { engine } from '../audio/engine'

/**
 * Reports taps from the spacebar and an on-screen pad as AudioContext times. Uses the
 * events' own timestamps, so a busy main thread doesn't make the player look late.
 */
export function useTapInput(active: boolean, onTap: (audioTime: number) => void) {
  const tap = useEffectEvent((timeStamp: number) => onTap(engine.audioTimeAt(timeStamp)))

  useEffect(() => {
    if (!active) return
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault() // no scrolling, and no click on a focused button
      if (!e.repeat) tap(e.timeStamp)
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') e.preventDefault() // Firefox clicks buttons on keyup
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [active])

  return (e: PointerEvent) => {
    if (active) onTap(engine.audioTimeAt(e.nativeEvent.timeStamp))
  }
}
