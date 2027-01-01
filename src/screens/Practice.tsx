import { useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Button, Segmented, Tape, accent } from '../components/ui'
import { LEVEL_NAMES } from '../game/levels'
import { canFocus, levelId, makePrompt, spotKindOf } from '../game/make'
import { listeningQuiz } from '../game/odd'
import { makeRhythmPrompt, makeSequencePrompt } from '../game/prompts'
import type { Skill } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { createRng } from '../game/rng'
import { Round } from '../rounds/Round'
import { dueSpots, withRound } from '../state/save'
import type { Settings } from '../state/save'
import { getSave, updateSave, updateSettings, useSave } from '../state/store'
import { roundName } from './skills'

const newSeed = () => `practice:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`

type DrillMode = 'standard' | 'gap' | 'memory' | 'pulse' | 'detect' | 'mistake'

const MODES: Partial<Record<Skill, readonly { value: DrillMode; label: string }[]>> = {
  sequence: [
    { value: 'standard', label: 'Standard' },
    { value: 'gap', label: 'Missing note' },
    { value: 'memory', label: 'Memory' },
  ],
  rhythm: [
    { value: 'standard', label: 'Standard' },
    { value: 'pulse', label: 'Keep the beat' },
  ],
  odd: [
    { value: 'standard', label: 'Standard' },
    { value: 'detect', label: 'Chord detective' },
    { value: 'mistake', label: 'Find the mistake' },
  ],
}

function makeDrillPrompt(skill: Skill, mode: DrillMode, settings: Settings, id: string, focus?: string) {
  if (skill === 'sequence' && mode === 'gap') {
    const prompt = makeSequencePrompt(id, 2)
    return { ...prompt, missing: createRng(id + ':gap').int(1, prompt.steps.length - 1) }
  }
  if (skill === 'sequence' && mode === 'memory') {
    return { ...makeSequencePrompt('memory:' + id, 2, undefined, 4), id, memory: true }
  }
  if (skill === 'rhythm' && mode === 'pulse') {
    return makeRhythmPrompt(id, 1, 'simple', undefined, true)
  }
  if (skill === 'odd' && (mode === 'detect' || mode === 'mistake')) {
    return listeningQuiz(id, mode === 'detect')
  }
  return makePrompt(skill, settings, id, focus)
}

/** Share of rounds built around something the player missed, while there is anything to bring back. */
const COMEBACK_RATE = 0.5

/**
 * The next round: its seed, and maybe a weak spot to build it around. What was tested a moment
 * ago waits a round, because repeating it at once would test memory of the last answer.
 */
function nextRound(skill: Skill, justTested: readonly string[] = []) {
  const save = getSave()
  const kind = spotKindOf(skill)
  const due = kind
    ? dueSpots(save, kind).filter((id) => !justTested.includes(id) && canFocus(kind, id, save.settings))
    : []
  const focus = Math.random() < COMEBACK_RATE ? due[Math.floor(Math.random() * due.length)] : undefined
  return { seed: newSeed(), focus }
}

function Levels({ skill, settings }: { skill: Skill; settings: Settings }) {
  switch (skill) {
    case 'key':
    case 'unmask':
      return (
        <Segmented
          label="Level"
          value={settings.keyLevel}
          options={LEVEL_NAMES.keyLevel}
          onChange={(keyLevel) => updateSettings({ keyLevel })}
        />
      )
    case 'rhythm':
      return (
        <>
          <Segmented
            label="Level"
            value={settings.rhythmLevel}
            options={LEVEL_NAMES.rhythmLevel}
            onChange={(rhythmLevel) => updateSettings({ rhythmLevel })}
          />
          <Segmented
            label="Meter"
            value={settings.meter}
            options={LEVEL_NAMES.meter}
            onChange={(meter) => updateSettings({ meter })}
          />
        </>
      )
    case 'sequence':
      return (
        <Segmented
          label="Level"
          value={settings.sequenceTier}
          options={LEVEL_NAMES.sequenceTier}
          onChange={(sequenceTier) => updateSettings({ sequenceTier })}
        />
      )
    case 'tuner':
      return (
        <Segmented
          label="Level"
          value={settings.tunerLevel}
          options={LEVEL_NAMES.tunerLevel}
          onChange={(tunerLevel) => updateSettings({ tunerLevel })}
        />
      )
    case 'odd':
      return (
        <Segmented
          label="What differs"
          value={settings.oddKind}
          options={LEVEL_NAMES.oddKind}
          onChange={(oddKind) => updateSettings({ oddKind })}
        />
      )
    case 'atlas':
      return null
  }
}

export function Practice({ skill }: { skill: Skill }) {
  const { settings } = useSave()
  const [mode, setMode] = useState<DrillMode>('standard')
  const [{ seed, focus }, setRound] = useState(() => nextRound(skill))
  const [scored, setScored] = useState<{ id: string; result: RoundResult } | null>(null)

  const modeOptions = MODES[skill]
  const activeMode = modeOptions?.some((o) => o.value === mode) ? mode : 'standard'

  // The id covers the mode and level too, so changing either swaps in a fresh round.
  const id = activeMode === 'standard' ? `${seed}:${levelId(skill, settings)}` : `${seed}:${activeMode}`
  const prompt = makeDrillPrompt(skill, activeMode, settings, id, focus)
  const result = scored?.id === id ? scored.result : null

  return (
    <main style={accent(skill)} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h1" className="text-3xl">{roundName(prompt)}</Tape>
        <div className="flex flex-wrap gap-2">
          {modeOptions && (
            <Segmented
              label="Mode"
              value={activeMode}
              options={modeOptions}
              onChange={(nextMode) => {
                setMode(nextMode)
                setRound(nextRound(skill))
              }}
            />
          )}
          {activeMode === 'standard' && <Levels skill={skill} settings={settings} />}
        </div>
      </div>
      <Round
        key={id}
        prompt={prompt}
        onScored={(r) => {
          updateSave((d) => withRound(d, r))
          setScored({ id, result: r })
        }}
      />
      {result && (
        <ScoreBar result={result} comeback={'focus' in prompt ? prompt.focus : undefined}>
          <Button
            variant="primary"
            onClick={() => {
              setRound(nextRound(skill, result.tested.map((t) => t.id)))
              window.scrollTo(0, 0)
            }}
          >
            Next round
          </Button>
        </ScoreBar>
      )}
    </main>
  )
}
