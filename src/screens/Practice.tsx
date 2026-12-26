import { useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Button, Segmented, Tape, accent } from '../components/ui'
import { canFocus, levelId, makePrompt, spotKindOf } from '../game/make'
import type { Skill } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { Round } from '../rounds/Round'
import { dueSpots, withRound } from '../state/save'
import type { Settings } from '../state/save'
import { getSave, updateSave, updateSettings, useSave } from '../state/store'
import { SKILLS } from './skills'

const newSeed = () => `practice:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`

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
          options={[
            { value: 1, label: 'Around C' },
            { value: 2, label: 'Up to 3 ♯/♭' },
            { value: 3, label: 'All 24 keys' },
          ]}
          onChange={(keyLevel) => updateSettings({ keyLevel })}
        />
      )
    case 'rhythm':
      return (
        <>
          <Segmented
            label="Level"
            value={settings.rhythmLevel}
            options={[
              { value: 1, label: 'Beats & eighths' },
              { value: 2, label: 'Sixteenths' },
              { value: 3, label: 'Syncopation' },
            ]}
            onChange={(rhythmLevel) => updateSettings({ rhythmLevel })}
          />
          <Segmented
            label="Meter"
            value={settings.meter}
            options={[
              { value: 'mixed', label: 'Mixed' },
              { value: 'simple', label: '4/4' },
              { value: 'compound', label: '6/8' },
            ]}
            onChange={(meter) => updateSettings({ meter })}
          />
        </>
      )
    case 'sequence':
      return (
        <Segmented
          label="Level"
          value={settings.sequenceTier}
          options={[
            { value: 0, label: 'Shape' },
            { value: 1, label: '1-3-5' },
            { value: 2, label: 'Five notes' },
            { value: 3, label: 'Full scale' },
          ]}
          onChange={(sequenceTier) => updateSettings({ sequenceTier })}
        />
      )
    case 'tuner':
      return (
        <Segmented
          label="Level"
          value={settings.tunerLevel}
          options={[
            { value: 1, label: 'Match the band' },
            { value: 2, label: 'Fine tuning' },
            { value: 3, label: 'From memory' },
          ]}
          onChange={(tunerLevel) => updateSettings({ tunerLevel })}
        />
      )
    case 'odd':
      return (
        <Segmented
          label="What differs"
          value={settings.oddKind}
          options={[
            { value: 'sound', label: 'Sound' },
            { value: 'chord', label: 'Chord' },
            { value: 'rhythm', label: 'Rhythm' },
            { value: 'tune', label: 'Tune' },
          ]}
          onChange={(oddKind) => updateSettings({ oddKind })}
        />
      )
    case 'atlas':
      return null
  }
}

export function Practice({ skill }: { skill: Skill }) {
  const { settings } = useSave()
  const [{ seed, focus }, setRound] = useState(() => nextRound(skill))
  const [scored, setScored] = useState<{ id: string; result: RoundResult } | null>(null)

  // The id covers the level too, so changing level swaps in a fresh round.
  const id = `${seed}:${levelId(skill, settings)}`
  const prompt = makePrompt(skill, settings, id, focus)
  const result = scored?.id === id ? scored.result : null

  return (
    <main style={accent(skill)} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h1" className="text-3xl">{SKILLS[skill].name}</Tape>
        <div className="flex flex-wrap gap-2">
          <Levels skill={skill} settings={settings} />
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
