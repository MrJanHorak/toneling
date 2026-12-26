import { useMemo, useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Toneling } from '../components/Toneling'
import { Button, Tape, accent } from '../components/ui'
import { SPOT_SKILL, levelsFor, makePrompt } from '../game/make'
import { SPOT_KINDS } from '../game/result'
import type { RoundResult, SpotKind } from '../game/result'
import { Round } from '../rounds/Round'
import { dueSpots, withRound } from '../state/save'
import type { SaveData } from '../state/save'
import { getSave, updateSave } from '../state/store'
import { SKILLS } from './skills'

interface Item { kind: SpotKind; id: string }
/** Keeps a session inside the daily five to ten minutes. */
const MAX_ROUNDS = 8

/** The queue, one kind after the other so neighbouring rounds differ. */
function queueOf(save: SaveData): Item[] {
  const lists = SPOT_KINDS.map((kind) =>
    dueSpots(save, kind)
      .filter((id) => levelsFor(kind, id, save.settings))
      .map((id): Item => ({ kind, id })),
  )
  const longest = Math.max(...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat()
}

export const comebackCount = (save: SaveData) => queueOf(save).length

/** Plays through what was missed. A miss gets one more go at the end. */
export function Comebacks() {
  const [queue, setQueue] = useState(() => queueOf(getSave()).slice(0, MAX_ROUNDS))
  const [seed] = useState(() => `comeback:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`)
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState<RoundResult | null>(null)
  const [won, setWon] = useState(0)

  const item = queue[index]
  const prompt = useMemo(() => {
    if (!item) return null
    const levels = levelsFor(item.kind, item.id, getSave().settings)!
    return makePrompt(SPOT_SKILL[item.kind], levels, `${seed}:${index}`, item.id)
  }, [item, seed, index])

  if (!prompt || !item) {
    const left = comebackCount(getSave())
    return (
      <main className="flex flex-col gap-5">
        <Tape as="h1" className="self-start text-3xl">Comebacks</Tape>
        <section className="flex flex-col items-center gap-5 rounded-2xl bg-panel p-6 text-center sm:p-10">
          <Toneling mood="happy" className="w-28" />
          <p className="max-w-prose text-pretty">
            {index === 0
              ? 'Nothing to bring back. When you miss a key, an interval or a rhythm, it waits for you here.'
              : `${won} of ${index} went right this time. ${
                  left > 0
                    ? 'Each one leaves the queue after two good rounds, so some will be back.'
                    : 'Your queue is empty now.'
                }`}
          </p>
          <a href="#/" className="inline-flex min-h-11 items-center rounded-lg bg-key px-6 font-semibold text-ink hover:brightness-110">
            Choose a mode
          </a>
        </section>
      </main>
    )
  }

  const { skill } = prompt
  return (
    <main style={accent(skill)} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tape as="h1" className="text-3xl">{SKILLS[skill].name}</Tape>
        <span className="text-sm text-muted">Comeback {index + 1} of {queue.length}</span>
      </div>
      <Round
        key={prompt.id}
        prompt={prompt}
        onScored={(r) => {
          updateSave((d) => withRound(d, r))
          setResult(r)
          const missed = r.tested.some((t) => t.id === item.id && t.missed)
          if (!missed) setWon(won + 1)
          else if (queue.indexOf(item) === index && queue.length < MAX_ROUNDS) setQueue([...queue, item])
        }}
      />
      {result && (
        <ScoreBar result={result} comeback={item.id}>
          <Button
            variant="primary"
            onClick={() => {
              setResult(null)
              setIndex(index + 1)
              window.scrollTo(0, 0)
            }}
          >
            {index + 1 < queue.length ? 'Next comeback' : 'Finish'}
          </Button>
        </ScoreBar>
      )}
    </main>
  )
}
