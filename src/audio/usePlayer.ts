import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { engine } from './engine'
import type { Playback, PlayOptions, Score } from './types'

export const useEngineStatus = () => useSyncExternalStore(engine.subscribe, engine.getStatus)

/**
 * Plays scores for one component. `playing` is the id passed to play(), so each button can
 * show its own state. Everything stops when the component unmounts.
 */
export function usePlayer<Id extends string>() {
  const [playing, setPlaying] = useState<Id | null>(null)
  const [marker, setMarker] = useState<number | null>(null)
  const current = useRef<Playback | null>(null)

  const play = useCallback((id: Id, score: Score, options?: Pick<PlayOptions, 'muted' | 'detune'>): Playback => {
    // Replacing a playback settles the previous one first, so ownership is checked below.
    const playback = engine.play(score, { ...options, onMarker: setMarker })
    current.current = playback
    setPlaying(id)
    setMarker(null)
    void playback.done.then(() => {
      if (current.current !== playback) return
      current.current = null
      setPlaying(null)
      setMarker(null)
    })
    return playback
  }, [])

  useLayoutEffect(
    () => () => {
      current.current = null
      engine.stop()
    },
    [],
  )

  return { play, stop: useCallback(() => engine.stop(), []), playing, marker }
}
