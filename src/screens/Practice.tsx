import { useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Button, Segmented, Tape, accent } from '../components/ui'
import { makeAtlasPrompt } from '../game/atlas'
import { makeKeyPrompt, makeRhythmPrompt, makeSequencePrompt } from '../game/prompts'
import type { Prompt, Skill } from '../game/prompts'
import type { RoundResult } from '../game/result'
import { makeUnmaskPrompt } from '../game/unmask'
import { Round } from '../rounds/Round'
import { withRound } from '../state/save'
import type { Settings } from '../state/save'
import { updateSave, updateSettings, useSave } from '../state/store'
import { SKILLS } from './skills'

function makePrompt(skill: Skill, settings: Settings, seed: string): Prompt {
  switch (skill) {
    case 'key':
      return makeKeyPrompt(seed, settings.keyLevel)
    case 'rhythm':
      return makeRhythmPrompt(seed, settings.rhythmLevel, settings.meter)
    case 'sequence':
      return makeSequencePrompt(seed, settings.sequenceTier)
    case 'unmask':
      return makeUnmaskPrompt(seed, settings.keyLevel)
    case 'atlas':
      return makeAtlasPrompt(seed)
  }
}

const newSeed = () => `practice:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`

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
    case 'atlas':
      return null
  }
}

export function Practice({ skill }: { skill: Skill }) {
  const { settings } = useSave()
  const [seed, setSeed] = useState(newSeed)
  const [scored, setScored] = useState<{ id: string; result: RoundResult } | null>(null)

  // The id covers the level too, so changing level swaps in a fresh round.
  const { keyLevel, rhythmLevel, sequenceTier, meter } = settings
  const level = { key: keyLevel, rhythm: `${rhythmLevel}-${meter}`, sequence: sequenceTier, unmask: keyLevel, atlas: '' }[skill]
  const id = `${seed}:${level}`
  const prompt = makePrompt(skill, settings, id)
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
        <ScoreBar result={result}>
          <Button
            variant="primary"
            onClick={() => {
              setSeed(newSeed())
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
