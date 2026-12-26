import { describe, expect, it } from 'vitest'
import { defaultSave, parseSave, withLessonRound } from '../state/save'
import { makePrompt } from './make'
import { LESSON_GOAL, LESSON_PASS, LESSONS, recommendedLesson } from './path'

describe('learning path', () => {
  it('recommends lessons in order and lets players finish them in any order', () => {
    let save = defaultSave()
    expect(recommendedLesson(save.path)?.id).toBe(LESSONS[0]!.id)
    save = withLessonRound(save, LESSONS[1]!.id, LESSON_PASS)
    save = withLessonRound(save, LESSONS[1]!.id, LESSON_PASS)
    expect(recommendedLesson(save.path)?.id).toBe(LESSONS[0]!.id)
    save = withLessonRound(save, LESSONS[0]!.id, LESSON_PASS)
    save = withLessonRound(save, LESSONS[0]!.id, LESSON_PASS)
    expect(recommendedLesson(save.path)?.id).toBe(LESSONS[2]!.id)
    expect(save.path[LESSONS[1]!.id]).toBe(LESSON_GOAL)
  })

  it('only counts qualifying scores, caps progress, and retains existing saves', () => {
    const id = LESSONS[0]!.id
    let save = parseSave('{"streak":{"current":3,"best":4,"lastDay":"2026-12-20"}}')
    expect(save.path).toEqual({})
    expect(withLessonRound(save, id, LESSON_PASS - 1)).toBe(save)
    expect(withLessonRound(save, 'unknown', 1000)).toBe(save)
    for (let i = 0; i < 3; i++) save = withLessonRound(save, id, 1000)
    expect(save.path[id]).toBe(LESSON_GOAL)
    expect(parseSave(JSON.stringify(save))).toEqual(save)
    expect(save.streak.current).toBe(3)
    expect(parseSave('{"path":{"shape":999,"beat":-2,"unknown":2}}').path).toEqual({ shape: LESSON_GOAL })
  })

  it('generates playable exercises with stable, unique lesson IDs', () => {
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length)
    for (const lesson of LESSONS) {
      const prompt = makePrompt(lesson.skill, { ...defaultSave().settings, ...lesson.levels }, `test:${lesson.id}`)
      expect(prompt.skill).toBe(lesson.skill)
    }
  })
})
