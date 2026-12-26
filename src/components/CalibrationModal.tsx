import { useEffect, useRef, useState } from 'react'
import { CALIBRATION, calibrationScore } from '../audio/scores'
import { usePlayer } from '../audio/usePlayer'
import { measureLatency } from '../game/calibration'
import type { Calibration } from '../game/calibration'
import { LATENCY_RANGE } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { BeatLights } from './BeatLights'
import { ClapPad } from './ClapPad'
import { TapPad } from './TapPad'
import { Guide } from './Toneling'
import { Button, Tape, accent } from './ui'

const { bpm, listenBeats, tapBeats } = CALIBRATION
const BEAT = 60 / bpm

const setLatency = (field: 'latencyMs' | 'clapLatencyMs', ms: number) =>
  updateSave((d) => ({
    ...d,
    [field]: Math.min(LATENCY_RANGE.max, Math.max(LATENCY_RANGE.min, ms)),
  }))

/** Measures the delay of taps, or of claps into a microphone that is already on. */
export function CalibrationModal({ input = 'tap', onClose }: { input?: 'tap' | 'clap'; onClose: () => void }) {
  const clap = input === 'clap'
  const field = clap ? 'clapLatencyMs' : 'latencyMs'
  const dialog = useRef<HTMLDialogElement>(null)
  const latencyMs = useSave()[field]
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
    const playback = play('clicks', calibrationScore({ hushed: clap }))
    tapStart.current = playback.startTime + listenBeats * BEAT
    if (!(await playback.done)) return
    const measured = measureLatency(taps.current, BEAT * 1000)
    if (measured.ok) setLatency(field, measured.latencyMs)
    setResult(measured)
  }

  function catchTap(time: number) {
    const ms = (time - tapStart.current) * 1000
    // Skip whatever belongs to the listening half.
    if (ms > -BEAT * 1000 * 0.2) taps.current.push(ms)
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
          <span id="calibration-title">{clap ? 'Clap calibration' : 'Tap calibration'}</span>
        </Tape>
        <Guide
          mood={playing ? 'listening' : result?.ok ? 'happy' : result ? 'encouraging' : 'ready'}
          title={result?.ok ? `Saved: ${result.latencyMs} ms` : undefined}
        >
          {playing
            ? marker !== null && marker >= 0
              ? clap ? 'Keep clapping on the beat.' : 'Tap with the click.'
              : 'Listen to four clicks…'
            : result?.ok
              ? 'I’ll take that off every ' + input + '. Calibrate again if you switch headphones.'
              : result?.reason === 'too-few'
                ? clap
                  ? 'I heard fewer than three claps. Clap four times in the same tempo after the clicks, closer to the microphone.'
                  : 'I caught fewer than three taps. Tap once on each of the last four clicks.'
                : result
                  ? 'Those ' + input + 's were too uneven to measure. Give it another go.'
                  : clap
                    ? 'Microphones add delay. Listen to four clicks, then clap four more yourself in the same tempo.'
                    : 'Headphones and screens add delay. Listen to four clicks, then tap along with four more.'}
        </Guide>
        <BeatLights countIn={listenBeats} beats={tapBeats} beatsPerBar={4} current={marker} label="Your turn" />
        {clap
          ? <ClapPad active={playing !== null} idleLabel="Press Start, then clap" onClap={catchTap} />
          : <TapPad active={playing !== null} idleLabel="Press Start, then tap here" onTap={catchTap} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="group" aria-label="Adjust latency by hand">
            <Button aria-label="5 ms less" onClick={() => setLatency(field, offset - 5)}>−</Button>
            <span className="min-w-16 text-center font-semibold">{offset} ms</span>
            <Button aria-label="5 ms more" onClick={() => setLatency(field, offset + 5)}>+</Button>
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
