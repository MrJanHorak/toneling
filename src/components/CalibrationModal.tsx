import { useEffect, useRef, useState } from 'react'
import { CALIBRATION, calibrationScore } from '../audio/scores'
import { usePlayer } from '../audio/usePlayer'
import { measureLatency } from '../game/calibration'
import type { Calibration } from '../game/calibration'
import { LATENCY_RANGE } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { BeatLights } from './BeatLights'
import { TapPad } from './TapPad'
import { Guide } from './Toneling'
import { Button, Tape, accent } from './ui'

const { bpm, listenBeats, tapBeats } = CALIBRATION
const BEAT = 60 / bpm

const setLatency = (latencyMs: number) =>
  updateSave((d) => ({
    ...d,
    latencyMs: Math.min(LATENCY_RANGE.max, Math.max(LATENCY_RANGE.min, latencyMs)),
  }))

export function CalibrationModal({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { latencyMs } = useSave()
  const { play, playing, marker } = usePlayer<'clicks'>()
  const taps = useRef<number[]>([])
  const tapStart = useRef(0)
  const [result, setResult] = useState<Calibration | null>(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function run() {
    setResult(null)
    taps.current = []
    const playback = play('clicks', calibrationScore())
    tapStart.current = playback.startTime + listenBeats * BEAT
    if (!(await playback.done)) return
    const measured = measureLatency(taps.current, BEAT * 1000)
    if (measured.ok) setLatency(measured.latencyMs)
    setResult(measured)
  }

  const offset = latencyMs ?? 0
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="calibration-title"
      style={accent('rhythm')}
      className="m-auto w-[min(34rem,calc(100vw-1.500rem))] rounded-2xl bg-desk p-5 text-cream ring-1 ring-line backdrop:bg-black/70 sm:p-6"
    >
      <div className="flex flex-col gap-5">
        <Tape as="h2" className="self-start text-2xl">
          <span id="calibration-title">Tap calibration</span>
        </Tape>
        <Guide
          mood={playing ? 'listening' : result?.ok ? 'happy' : result ? 'encouraging' : 'ready'}
          title={result?.ok ? `Saved: ${result.latencyMs} ms` : undefined}
        >
          {playing
            ? marker !== null && marker >= 0
              ? 'Tap with the click.'
              : 'Listen to four clicks…'
            : result?.ok
              ? 'I’ll take that off every tap. Calibrate again if you switch headphones.'
              : result?.reason === 'too-few'
                ? 'I caught fewer than three taps. Tap once on each of the last four clicks.'
                : result
                  ? 'Those taps were too uneven to measure. Give it another go.'
                  : 'Headphones and screens add delay. Listen to four clicks, then tap along with four more.'}
        </Guide>
        <BeatLights countIn={listenBeats} beats={tapBeats} beatsPerBar={4} current={marker} label="Your turn" />
        <TapPad
          active={playing !== null}
          idleLabel="Press Start, then tap here"
          onTap={(time) => {
            const ms = (time - tapStart.current) * 1000
            // Skip taps that belong to the listening half.
            if (ms > -BEAT * 1000 * 0.2) taps.current.push(ms)
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="group" aria-label="Adjust latency by hand">
            <Button aria-label="5 ms less" onClick={() => setLatency(offset - 5)}>−</Button>
            <span className="min-w-16 text-center font-semibold">{offset} ms</span>
            <Button aria-label="5 ms more" onClick={() => setLatency(offset + 5)}>+</Button>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => dialog.current?.close()}>Done</Button>
            <Button variant="primary" disabled={playing !== null} onClick={() => void run()}>
              {result ? 'Again' : 'Start'}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
