import { useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { COUNT_IN, pulseScore, rhythmScore } from '../audio/scores'
import { useMicrophone } from '../audio/useMicrophone'
import { usePlayer } from '../audio/usePlayer'
import { BeatLights } from '../components/BeatLights'
import { CalibrationModal } from '../components/CalibrationModal'
import { ClapPad } from '../components/ClapPad'
import { HitTimeline, SyllableLine } from '../components/HitTimeline'
import { MicToggle } from '../components/MicToggle'
import { TapPad } from '../components/TapPad'
import { TempoDial } from '../components/TempoDial'
import { Guide } from '../components/Toneling'
import { Button, Toggle, accent } from '../components/ui'
import { tempoFeedback, timingAdvice } from '../game/feedback'
import type { RhythmPrompt } from '../game/prompts'
import { METER, tapsInPattern, testedCells } from '../game/rhythm'
import { roundTotal, scoreBpm, scoreRhythmTaps, tapWindows } from '../game/scoring'
import type { RhythmScore, SkillScore } from '../game/scoring'
import { updateSettings, useSave } from '../state/store'
import type { RoundProps } from './types'

function praise(points: number) {
  if (points >= 950) return 'Locked in!'
  if (points >= 750) return 'That grooves.'
  if (points >= 450) return 'Getting there.'
  return 'A tricky one.'
}

export function RhythmRound({ prompt, onScored, tempo: fixedTempo }: RoundProps<RhythmPrompt> & {
  tempo?: boolean
}) {
  const { settings, latencyMs, clapLatencyMs } = useSave()
  const mic = useMicrophone()
  // How the scored take was played, for the advice that goes with it.
  const [clapped, setClapped] = useState(false)
  const [calibrating, setCalibrating] = useState(false)
  const { play, stop, playing, marker } = usePlayer<'listen' | 'tap' | 'pulse'>()
  const taps = useRef<number[]>([])
  const patternStart = useRef(0)
  const [heard, setHeard] = useState(false)
  const [silentTake, setSilentTake] = useState(false)
  const [rhythm, setRhythm] = useState<RhythmScore | null>(null)
  const [bpmGuess, setBpmGuess] = useState(100)
  const [tempo, setTempo] = useState<SkillScore | null>(null)
  // Fixed when the take is scored, so flipping the switch later can't reopen the round.
  const [askTempo, setAskTempo] = useState(false)

  const { pattern, onsets, bpm, minIoiMs } = prompt
  const beatMs = 60_000 / bpm
  const beats = pattern.cells.length
  const meter = METER[pattern.feel]
  const over = rhythm !== null && (!askTempo || tempo !== null)

  function finish(r: RhythmScore, t: SkillScore | null) {
    const scores = [
      { skill: 'rhythm' as const, points: r.points },
      ...(t ? [{ skill: 'tempo' as const, points: t.points }] : []),
    ]
    onScored({ total: roundTotal(scores.map((s) => s.points)), scores, tested: testedCells(pattern, r, beatMs) })
  }

  async function tapBack() {
    taps.current = []
    setSilentTake(false)
    const clapping = mic.on
    const playback = play('tap', rhythmScore(prompt, { withPattern: false, hushed: clapping || prompt.pulse === true }))
    patternStart.current = playback.startTime + (COUNT_IN * beatMs) / 1000
    if (!(await playback.done)) return

    const targets = onsets.map((beat) => beat * beatMs)
    const latency = (clapping ? clapLatencyMs : latencyMs) ?? 0
    const played = tapsInPattern(taps.current, {
      latencyMs: latency,
      beatMs,
      beats,
      lastOnsetMs: targets.at(-1)!,
      missMs: tapWindows(minIoiMs).miss,
    })
    if (played.length === 0) return setSilentTake(true)

    const scored = scoreRhythmTaps(targets, played, latency, minIoiMs)
    const withTempo = fixedTempo ?? settings.tempoGuess
    engine.chime(scored.points >= 750 ? 'great' : scored.points >= 400 ? 'okay' : 'miss')
    setRhythm(scored)
    setClapped(clapping)
    setAskTempo(withTempo)
    if (!withTempo) finish(scored, null)
  }

  function lockTempo() {
    if (!rhythm || tempo) return
    stop()
    const scored = scoreBpm(bpmGuess, bpm)
    engine.chime(scored.points >= 800 ? 'great' : scored.points >= 400 ? 'okay' : 'miss')
    setTempo(scored)
    finish(rhythm, scored)
  }

  const answer = mic.on ? 'Clap it back' : 'Tap it back'
  const catchTap = (time: number) => void taps.current.push((time - patternStart.current) * 1000)

  const listenButton = (
    <Button
      variant={heard ? 'secondary' : 'primary'}
      disabled={playing === 'tap'}
      onClick={() => {
        if (playing === 'listen') return stop()
        setHeard(true)
        play('listen', rhythmScore(prompt, { withPattern: true }))
      }}
    >
      {playing === 'listen' ? 'Stop' : heard ? 'Listen again' : 'Listen'}
    </Button>
  )

  if (rhythm) {
    const deltas = rhythm.taps.flatMap((t) => (t.deltaMs === null ? [] : [t.deltaMs]))
    // With a big uncorrected delay, taps pair up with the wrong notes and "late" can read as
    // "early". So a poor take gets no timing advice, only the pointer to calibration.
    const reliable = rhythm.points >= 450
    const advice = reliable ? timingAdvice(deltas) : null
    const mean = deltas.reduce((a, b) => a + b, 0) / (deltas.length || 1)
    return (
      <div className="flex flex-col gap-5">
        <Guide mood={playing ? 'listening' : rhythm.points >= 750 ? 'happy' : 'encouraging'} title={praise(rhythm.points)}>
          {settings.syllables !== 'off' && (
            <p>Say it: <SyllableLine pattern={pattern} syllables={settings.syllables} /></p>
          )}
          {advice && <p>{advice}</p>}
          {(clapped ? clapLatencyMs : latencyMs) === null && (!reliable || Math.abs(mean) > 40) && (
            <p>
              {clapped
                ? 'Did your claps feel right? Then the microphone adds delay: press “Calibrate claps” in the next round.'
                : 'Did your taps feel right? Then your device adds delay: press Calibrate at the top.'}
            </p>
          )}
          {tempo && <p>{tempoFeedback(bpmGuess, bpm, tempo.badge)}</p>}
        </Guide>
        <HitTimeline pattern={pattern} bpm={bpm} score={rhythm} syllables={settings.syllables} />
        {!over && (
          <section style={accent('tempo')} aria-label="Tempo guess" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
            <p className="text-center text-lg font-semibold">How fast were the count-in clicks?</p>
            <TempoDial value={bpmGuess} onChange={setBpmGuess} />
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => (playing === 'pulse' ? stop() : play('pulse', pulseScore(bpmGuess)))}>
                {playing === 'pulse' ? 'Stop' : 'Hear my guess'}
              </Button>
              <Button variant="primary" onClick={lockTempo}>Lock in {bpmGuess} BPM</Button>
            </div>
          </section>
        )}
        <div className="flex flex-wrap gap-3">{listenButton}</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Guide
        mood={playing ? 'listening' : silentTake ? 'encouraging' : heard ? 'thinking' : 'ready'}
        title={`${meter.label}, ${pattern.bars} ${pattern.bars === 1 ? 'bar' : 'bars'}`}
      >
        {prompt.pulse && playing !== 'tap' && !silentTake
          ? 'Listen for the pulse. After four clicks, keep tapping eight steady beats in silence.'
          : playing === 'tap'
          ? marker !== null && marker >= 0 ? 'Go!' : 'Four clicks, then it’s yours…'
          : playing === 'listen'
            ? 'Listen for the drum. The soft click keeps the beat.'
            : silentTake
              ? mic.on
                ? 'I didn’t hear any claps. Clap closer to the microphone, after the four clicks.'
                : 'I didn’t catch any taps. Use the pad or the spacebar after the four clicks.'
              : heard
                ? `Got it? ${mic.on ? 'Clap' : 'Tap'} it back after four clicks, or listen again.`
                : pattern.feel === 'simple'
                  ? 'Each beat splits in two. Listen first, then tap it back.'
                  : 'Each beat splits in three. Listen first, then tap it back.'}
      </Guide>
      <BeatLights countIn={COUNT_IN} beats={beats} beatsPerBar={meter.beatsPerBar} current={prompt.pulse && playing === 'tap' && marker !== null && marker >= 0 ? null : marker} />
      {mic.on ? (
        <ClapPad active={playing === 'tap'} idleLabel={heard ? `Press “${answer}” to start` : 'Listen first'} onClap={catchTap} />
      ) : (
        <TapPad active={playing === 'tap'} idleLabel={heard ? `Press “${answer}” to start` : 'Listen first'} onTap={catchTap} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {listenButton}
        <Button
          variant={heard ? 'primary' : 'secondary'}
          disabled={!heard || playing === 'listen'}
          onClick={() => (playing === 'tap' ? stop() : void tapBack())}
        >
          {playing === 'tap' ? 'Cancel' : answer}
        </Button>
        {fixedTempo === undefined && (
          <Toggle
            label="Guess the tempo too"
            checked={settings.tempoGuess}
            onChange={(tempoGuess) => updateSettings({ tempoGuess })}
          />
        )}
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <MicToggle
          label="Clap instead"
          status={mic.status}
          tip="The clicks go silent after the count-in, so I only hear you."
          disabled={playing === 'tap'}
          onToggle={mic.toggle}
        />
        {mic.on && (
          <Button disabled={playing === 'tap'} onClick={() => { stop(); setCalibrating(true) }}>
            {clapLatencyMs === null ? 'Calibrate claps' : `Clap delay: ${clapLatencyMs} ms`}
          </Button>
        )}
      </div>
      {calibrating && <CalibrationModal input="clap" onClose={() => setCalibrating(false)} />}
    </div>
  )
}
