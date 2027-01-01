import { engine } from '../audio/engine'
import { ChallengeArt } from '../components/ChallengeArt'
import { useRef, useState } from 'react'
import { ScoreBar } from '../components/ScoreBar'
import { Button, Meter, Tape, accent } from '../components/ui'
import { LESSON_GOAL, LESSON_PASS, LESSONS, recommendedLesson } from '../game/path'
import type { Lesson } from '../game/path'
import { makePrompt } from '../game/make'
import type { RoundResult } from '../game/result'
import { Round } from '../rounds/Round'
import { withLessonRound, withRound } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { SKILLS } from './skills'

const linkStyle = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-key px-5 py-2 font-semibold text-ink hover:brightness-110'
const newSeed = () => `path:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`

function LessonRound({ lesson }: { lesson: Lesson }) {
  const save = useSave()
  const [seed, setSeed] = useState(newSeed)
  const [result, setResult] = useState<RoundResult | null>(null)
  const credited = useRef(false)
  const prompt = makePrompt(lesson.skill, { ...save.settings, ...lesson.levels }, seed)
  const points = result?.scores.find((score) => score.skill === SKILLS[lesson.skill].score)?.points ?? 0
  const count = save.path[lesson.id] ?? 0
  const next = recommendedLesson(save.path)

  return (
    <main style={accent(lesson.skill)} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <a href="#/path" className="text-sm underline underline-offset-4">← Learning path</a>
          <Tape as="h1" className="mt-2 text-3xl">{lesson.title}</Tape>
        </div>
        <p className="text-sm text-muted">{count} of {LESSON_GOAL} successful rounds</p>
      </div>
      <section className="rounded-2xl bg-panel p-5 text-pretty">
        <p>{lesson.aim}</p>
        <p className="mt-2 text-sm text-cream/90">{lesson.learn}</p>
        <p className="mt-2 text-sm text-muted">{lesson.tip} Score at least {LESSON_PASS} out of 1,000 twice to complete this lesson. The two rounds do not need to be consecutive.</p>
      </section>
      <Round key={seed} prompt={prompt} tempo={false} onScored={(r) => {
        if (credited.current) return
        credited.current = true
        const lessonPoints = r.scores.find((score) => score.skill === SKILLS[lesson.skill].score)?.points ?? 0
        updateSave((data) => withLessonRound(withRound(data, r), lesson.id, lessonPoints))
        setResult(r)
      }} />
      {result && (
        <ScoreBar result={result} skillScore={SKILLS[lesson.skill].score}>
          <p className="w-full text-sm" role="status">{count >= LESSON_GOAL ? 'Lesson complete!' : points >= LESSON_PASS ? `That round counts. ${LESSON_GOAL - count} more to complete the lesson.` : 'Try another round when you are ready.'}</p>
          {count >= LESSON_GOAL && next && <a href={`#/path/${next.id}`} onClick={() => { if (engine.getStatus() !== 'ready') void engine.unlock() }} className={linkStyle}>Next: {next.title}</a>}
          <Button variant="primary" onClick={() => {
            credited.current = false
            setResult(null)
            setSeed(newSeed())
            window.scrollTo(0, 0)
          }}>Try another round</Button>
          <a href="#/path" className="inline-flex min-h-11 items-center px-3 underline underline-offset-4">Back to path</a>
        </ScoreBar>
      )}
    </main>
  )
}

export function LearningPath({ lessonId }: { lessonId?: string }) {
  const save = useSave()
  const selected = LESSONS.find((lesson) => lesson.id === lessonId)
  const recommended = recommendedLesson(save.path)
  const complete = LESSONS.filter((lesson) => (save.path[lesson.id] ?? 0) >= LESSON_GOAL).length

  if (selected) return <LessonRound key={selected.id} lesson={selected} />

  return (
    <main className="flex flex-col gap-5">
      <section className="rounded-2xl bg-panel p-6">
        <Tape as="h1" className="text-3xl">Learning path</Tape>
        <p className="mt-3 max-w-prose text-pretty">Build your ear from melodic shape and a steady beat to full-scale melodies and syncopation. Every lesson uses the existing practice rounds; you can play them in any order.</p>
        <div className="mt-3 max-w-sm">
          <Meter value={complete / LESSONS.length} label={`${complete} of ${LESSONS.length} lessons complete`} />
        </div>
        <p className="mt-2 text-sm text-muted">{complete} of {LESSONS.length} lessons complete. Two rounds scoring at least {LESSON_PASS} out of 1,000 complete each lesson.</p>
        {recommended && <a className={`${linkStyle} mt-4`} href={`#/path/${recommended.id}`} onClick={() => { if (engine.getStatus() !== 'ready') void engine.unlock() }}>Next: {recommended.title}</a>}
        {!recommended && <p className="mt-4 font-semibold">You completed the path. Revisit any lesson below.</p>}
      </section>
      {lessonId && <p role="alert">That lesson could not be found. Choose one below.</p>}
      <ol className="grid gap-4 sm:grid-cols-2">
        {LESSONS.map((lesson, index) => {
          const count = save.path[lesson.id] ?? 0
          return (
            <li key={lesson.id} style={accent(lesson.skill)} className="flex flex-col gap-3 rounded-2xl bg-panel p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm text-muted">Lesson {index + 1} · {count >= LESSON_GOAL ? 'Complete' : `${count} of ${LESSON_GOAL} successful rounds`}</p>
                  <h2 className="text-xl font-semibold">{lesson.title}</h2>
                </div>
                <ChallengeArt kind={count >= LESSON_GOAL ? 'trophy' : lesson.skill} className="w-1/3 max-w-24 shrink-0" />
              </div>
              <p className="grow text-pretty text-cream/90">{lesson.aim}</p>
              <a href={`#/path/${lesson.id}`} onClick={() => { if (engine.getStatus() !== 'ready') void engine.unlock() }} className="inline-flex min-h-11 items-center self-start rounded-lg bg-(--accent) px-4 font-semibold text-ink hover:brightness-110">{count ? 'Practice again' : 'Start lesson'}</a>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
