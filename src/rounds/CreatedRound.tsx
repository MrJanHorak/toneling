import { useState } from 'react'
import { engine } from '../audio/engine'
import { pulseScore, rhythmScore, sequenceScore } from '../audio/scores'
import { micSupported, useMicrophone } from '../audio/useMicrophone'
import { usePlayer } from '../audio/usePlayer'
import { MicToggle } from '../components/MicToggle'
import { PitchFader } from '../components/PitchFader'
import { SingMeter } from '../components/SingMeter'
import { TempoDial } from '../components/TempoDial'
import { Guide } from '../components/Toneling'
import { Button } from '../components/ui'
import type { CreatedPrompt } from '../game/customMusic'
import type { RoundResult } from '../game/result'
import { attemptPoints, roundTotal, scoreBpm, scoreSequence } from '../game/scoring'
import { stepLabel } from '../game/theory'
import { TUNER, TUNER_TRIES, centsText, inTune, scoreTuning, tuningHint } from '../game/tuner'
import { useSave } from '../state/store'

type Props<T extends CreatedPrompt> = { prompt: T; onScored: (result: RoundResult) => void }

/** The creator's pulse is hidden until the player commits to a tempo. */
export function CreatedTempoRound({ prompt, onScored }: Props<Extract<CreatedPrompt, { custom: 'tempo' }>>) {
  const { play, stop, playing } = usePlayer<'rhythm' | 'pulse'>()
  const [heard, setHeard] = useState(false)
  const [guess, setGuess] = useState(100)
  const [points, setPoints] = useState<number | null>(null)

  function check() {
    if (!heard || points !== null) return
    stop()
    const score = scoreBpm(guess, prompt.bpm)
    setPoints(score.points)
    engine.chime(score.points >= 800 ? 'great' : score.points >= 500 ? 'okay' : 'miss')
    onScored({ total: roundTotal([score.points]), scores: [{ skill: 'tempo', points: score.points }], tested: [] })
  }

  return <div className="flex flex-col gap-5">
    <Guide mood={points !== null ? 'happy' : playing ? 'listening' : heard ? 'thinking' : 'ready'}
      title={points !== null ? 'Tempo revealed' : 'How fast is this rhythm?'}>
      {points !== null ? `The creator set it to ${prompt.bpm} BPM. Your guess was ${guess} BPM.`
        : 'Listen for the steady beat under the hits. Set the dial, try your pulse, then lock in your guess.'}
    </Guide>
    <div className="flex flex-wrap gap-3">
      <Button variant="primary" onClick={() => {
        if (playing === 'rhythm') return stop()
        setHeard(true)
        play('rhythm', rhythmScore(prompt.rhythm, { withPattern: true }))
      }}>{playing === 'rhythm' ? 'Stop' : heard ? 'Play rhythm again' : 'Play the rhythm'}</Button>
      <Button onClick={() => playing === 'pulse' ? stop() : play('pulse', pulseScore(guess))}>
        {playing === 'pulse' ? 'Stop pulse' : 'Hear my tempo'}
      </Button>
    </div>
    <TempoDial value={guess} onChange={setGuess} />
    {points === null && <Button variant="primary" disabled={!heard} onClick={check}>Lock in tempo</Button>}
  </div>
}

/** Match a shifted authored melody to the reference by ear. */
export function CreatedTunerRound({ prompt, onScored }: Props<Extract<CreatedPrompt, { custom: 'tuner' }>>) {
  const { play, stop, playing } = usePlayer<'reference' | 'shifted'>()
  const [heard, setHeard] = useState(false)
  const [shift, setShift] = useState(0)
  const [checks, setChecks] = useState<number[]>([])
  const [over, setOver] = useState(false)
  const error = prompt.offset + shift
  const last = checks.at(-1)
  const hint = last === undefined ? null : tuningHint(prompt.offset + last, 3)
  const solved = last !== undefined && inTune(prompt.offset + last, 3)

  function change(cents: number) {
    setShift(cents)
    if (playing === 'shifted') engine.setMelodyDetune(prompt.offset + cents)
  }

  function check() {
    if (!heard || over || checks.includes(shift)) return
    const all = [...checks, shift]
    setChecks(all)
    const right = inTune(error, 3)
    engine.chime(right ? 'great' : scoreTuning(error, 3) >= 500 ? 'okay' : 'miss')
    if (!right && all.length < TUNER_TRIES) return
    setOver(true)
    const points = Math.max(...all.map((value, index) => attemptPoints(scoreTuning(prompt.offset + value, 3), index)))
    onScored({ total: roundTotal([points]), scores: [{ skill: 'tuning', points }], tested: [] })
  }

  return <div className="flex flex-col gap-5">
    <Guide mood={solved ? 'happy' : hint ? 'encouraging' : playing ? 'listening' : heard ? 'thinking' : 'ready'}
      title={over ? solved ? 'In tune!' : 'The true pitch' : hint ? hint.headline : 'Tune the creator’s melody'}>
      {over ? `Your last setting was ${centsText(prompt.offset + last!)}. The green mark shows the matching pitch.`
        : hint ? `${hint.advice} ${TUNER_TRIES - checks.length} ${TUNER_TRIES - checks.length === 1 ? 'try' : 'tries'} left.`
        : 'Hear the original, then play the shifted version. Slide its pitch until it matches.'}
    </Guide>
    <div className="flex flex-wrap gap-3">
      <Button variant="primary" onClick={() => playing === 'reference' ? stop() : play('reference', sequenceScore(prompt.melody))}>
        {playing === 'reference' ? 'Stop' : 'Hear original'}
      </Button>
      <Button onClick={() => {
        if (playing === 'shifted') return stop()
        setHeard(true)
        play('shifted', sequenceScore(prompt.melody), { detune: error })
      }}>{playing === 'shifted' ? 'Stop' : 'Play shifted melody'}</Button>
    </div>
    <PitchFader value={shift} reach={TUNER[3].reach} nudge={TUNER[3].nudge} disabled={!heard}
      marks={[...checks.map((value, index) => ({ value, label: String(index + 1), tone: 'missed' as const })),
        ...(over ? [{ value: -prompt.offset, label: 'In tune', tone: 'answer' as const }] : [])]}
      onChange={change} />
    {!over && <Button variant="primary" disabled={!heard || checks.includes(shift)} onClick={check}>
      {!heard ? 'Play the shifted melody first' : checks.includes(shift) ? 'Move the slider first' : 'Check the tuning'}
    </Button>}
  </div>
}

/** Microphone capture checks the pitches in order; the creator's note lengths are playback only. */
export function CreatedSingRound({ prompt, onScored }: Props<Extract<CreatedPrompt, { custom: 'sing' }>>) {
  const { pitchLabels } = useSave().settings
  const { play, stop, playing } = usePlayer<'melody'>()
  const mic = useMicrophone()
  const [heard, setHeard] = useState(false)
  const [recording, setRecording] = useState(false)
  const [answer, setAnswer] = useState<number[]>([])
  const [points, setPoints] = useState<number | null>(null)
  const { melody } = prompt
  const label = (step: number) => stepLabel(step, melody.key, pitchLabels)
  const active = recording && mic.on && playing === null && answer.length < melody.steps.length

  function finish() {
    if (answer.length !== melody.steps.length || points !== null) return
    setRecording(false)
    const score = scoreSequence(answer, melody.steps).points
    setPoints(score)
    engine.chime(score >= 800 ? 'great' : score >= 500 ? 'okay' : 'miss')
    onScored({ total: roundTotal([score]), scores: [{ skill: 'sequence', points: score }], tested: [] })
  }

  return <div className="flex flex-col gap-5">
    <Guide mood={points !== null ? 'happy' : playing ? 'listening' : active ? 'thinking' : 'ready'}
      title={points !== null ? 'Melody checked' : `Sing back ${melody.steps.length} notes`}>
      {points !== null ? `The melody was ${melody.steps.map(label).join(', ')}. Your notes were ${answer.map(label).join(', ')}.`
        : 'Listen, turn on your microphone, then sing the notes in order. Hold each note and leave a short gap between repeated notes. Only pitch order is scored.'}
    </Guide>
    <Button variant="primary" className="self-start" onClick={() => {
      if (playing === 'melody') return stop()
      setHeard(true)
      setRecording(false)
      play('melody', sequenceScore(melody))
    }}>{playing === 'melody' ? 'Stop' : heard ? 'Play melody again' : 'Play the melody'}</Button>
    {points === null && <>
      <MicToggle label="Use microphone" status={mic.status} tip="Sing each note and hold it briefly." onToggle={mic.toggle} />
      {!micSupported() && <p role="status" className="text-sm text-muted">This round needs a browser with microphone support.</p>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={!heard || !mic.on || playing !== null} onClick={() => { setAnswer([]); setRecording(true) }}>Start singing</Button>
        <Button disabled={answer.length === 0 || points !== null} onClick={() => setAnswer(answer.slice(0, -1))}>Undo last note</Button>
      </div>
      {mic.on && <SingMeter active={active} idleText={!heard ? 'Play the melody first' : recording ? 'Replay or start a new take' : 'Press Start singing'}
        keyOf={melody.key} choices={melody.choices} label={label} onNote={({ step }) => setAnswer((notes) => notes.length < melody.steps.length ? [...notes, step] : notes)} />}
      <p role="status" className="text-sm text-muted">Captured {answer.length} of {melody.steps.length} notes: {answer.map(label).join(', ') || 'none yet'}</p>
      <Button variant="primary" disabled={answer.length !== melody.steps.length} onClick={finish}>Check my singing</Button>
    </>}
  </div>
}
