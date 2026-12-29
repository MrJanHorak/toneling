import { replayChallenge } from '../state/save'
import { describe, expect, it } from 'vitest'
import { assignmentTotals, defaultSave, parseSave, withAssignmentRound } from '../state/save'
import { namedChallenge, MAX_ASSIGNED, assignmentPrompts, decodeAssignment, encodeAssignment } from './assignment'
import type { Assignment } from './assignment'
import { LEVEL_CHOICES } from './levels'
import type { Skill } from './prompts'
import { assignmentText } from './share'
import { validCustom } from './customMusic'
import { oddScore, rhythmScore, sequenceScore } from '../audio/scores'

const week: Assignment = {
  seed: 'x7f3q2',
  title: 'Week 3: “terços” & 6/8 (part 1.) 100% 🎵',
  parts: [{ skill: 'key', level: '2', count: 3 }, { skill: 'rhythm', level: '1simple', count: 2 }],
}

describe('assignment links', () => {
  it('survive the trip, whatever the title', () => {
    const code = encodeAssignment(week)
    expect(code).toMatch(/^1\.x7f3q2\.k2x3-r1simplex2\.[A-Za-z0-9%]+$/)
    expect(decodeAssignment(code)).toEqual(week)
    expect(decodeAssignment(encodeAssignment({ ...week, title: '' }))).toEqual({ ...week, title: '' })
  })

  // A changed code would silently alter assignments teachers have already sent out.
  it('keeps published codes', () => {
    const codes = Object.fromEntries(Object.entries(LEVEL_CHOICES).map(([skill, c]) => [skill, c.map((x) => x.code).join(' ')]))
    expect(codes).toEqual({
      key: '1 2 3',
      rhythm: '1mixed 1simple 1compound 2mixed 2simple 2compound 3mixed 3simple 3compound pulse',
      sequence: '0 1 2 3 five gap memory',
      unmask: '1 2 3',
      atlas: '',
      tuner: '1 2 3',
      odd: 'sound chord rhythm tune detect mistake',
    })
    expect(decodeAssignment('1.abc.k1x1-r1mixedx1-s0x1-u1x1-ax1-t1x1-osoundx1.')!.parts.map((p) => p.skill)).toEqual([
      'key', 'rhythm', 'sequence', 'unmask', 'atlas', 'tuner', 'odd',
    ])
  })

  it('refuses damaged or made-up links', () => {
    const good = encodeAssignment(week)
    for (const bad of [
      '', 'a', '1', '1.x', '1.x7.', `2${good.slice(1)}`, '1.x7.k9x1.', '1.x7.z1x1.', '1.x7.k1x0.', '1.x7.k1x99.',
      '1.x7.k1.', '1.x7.k1x2-.', '1.X7.k1x1.', '1.x7.k1x1.%E2%80', '1.x7.k1x1.a.b', `1.x7.k1x${MAX_ASSIGNED}-k1x1.`,
      '1.__proto__.k1x1.', '1.x7.k1x1x1.',
    ]) expect(decodeAssignment(bad), bad).toBeNull()
  })

  it('gives everyone the same rounds at every level', () => {
    for (const [skill, choices] of Object.entries(LEVEL_CHOICES)) for (const { code } of choices) {
      const a: Assignment = { seed: 'abc', title: '', parts: [{ skill: skill as Skill, level: code, count: 3 }] }
      const prompts = assignmentPrompts(a)
      expect(prompts.map((p) => p.skill)).toEqual([skill, skill, skill])
      expect(new Set(prompts.map((p) => p.id)).size).toBe(3)
      expect(assignmentPrompts(decodeAssignment(encodeAssignment(a))!)).toEqual(prompts)
    }
  })

  it('resumes practice without changing the first score or lowering a best', () => {
    const code = '1.test.ax2.'
    const partial = withAssignmentRound(defaultSave(), code, 100)
    expect(replayChallenge(partial, code)).toBe(partial)
    const first = withAssignmentRound(partial, code, 200)
    const retry = replayChallenge(replayChallenge(first, code), code, 4000)
    const saved = parseSave(JSON.stringify({ ...retry, favorites: [code, code, 'invalid'] }))
    expect(saved.favorites).toEqual([code])
    expect(saved.assignments[0]?.best).toBe(300)
    const done = replayChallenge(saved, code, 5000)
    expect(assignmentTotals(done, code)).toEqual([100, 200])
    expect(replayChallenge(done, code).assignments[0]?.best).toBe(9000)
  })

  it('remembers progress per link', () => {
    const code = encodeAssignment(week)
    let d = withAssignmentRound(defaultSave(), code, 4000)
    d = withAssignmentRound(d, '1.other.ax1.', 100)
    d = withAssignmentRound(d, code, 3000)
    expect(assignmentTotals(d, code)).toEqual([4000, 3000])
    expect(assignmentTotals(d, 'unknown')).toEqual([])
    expect(parseSave(JSON.stringify(d))).toEqual(d)
    expect(parseSave('{"assignments":[{"code":"nope","totals":[1]},{"code":7},null]}').assignments).toEqual([])
  })

  it('formats a shared challenge result', () => {
    const text = assignmentText({ title: 'Week 3', name: ' Ada ', totals: [5000, 2500], skills: ['key', 'rhythm'] })
    expect(text).toBe('Toneling challenge: Week 3\nAda\n7,500 / 10,000\n🎹 🟩🟩🟩🟩🟩 5,000\n🥁 🟩🟩🟩⬛⬛ 2,500')
  })

  it('round-trips original rhythm, melody, and odd-one-out parts without changing published links', () => {
    const authored: Assignment = {
      seed: 'new12', title: 'A friend’s tune 🎵',
      parts: [
        { skill: 'rhythm', level: 'custom', count: 1, custom: { kind: 'rhythm', bpm: 96, beats: [1, 5, 3, 5] } },
        { skill: 'sequence', level: 'custom', count: 1, custom: { kind: 'melody', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 0.5, 0.5, 2] } },
        { skill: 'odd', level: 'custom', count: 1, custom: { kind: 'odd-rhythm', bpm: 90, beats: [1, 5, 3, 5], changedBeat: 1, changedMask: 7 } },
        { skill: 'odd', level: 'custom', count: 1, custom: { kind: 'odd-melody', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2], changedNote: 2, changedStep: 4 } },
      ],
    }
    const code = encodeAssignment(authored)
    expect(code.length).toBeLessThan(1100)
    expect(decodeAssignment(code)).toEqual(authored)
    const prompts = assignmentPrompts(decodeAssignment(code)!)
    expect(prompts.map((prompt) => prompt.skill)).toEqual(['rhythm', 'sequence', 'odd', 'odd'])
    if (prompts[0]?.skill !== 'rhythm' || 'custom' in prompts[0]
      || prompts[1]?.skill !== 'sequence' || 'custom' in prompts[1]
      || prompts[2]?.skill !== 'odd' || prompts[3]?.skill !== 'odd') throw new Error('Wrong authored prompt type')
    expect(prompts[0].onsets).toEqual([0, 1, 1.5, 2, 2.25, 3, 3.5])
    expect(rhythmScore(prompts[0], { withPattern: true }).events.length).toBeGreaterThan(0)
    expect(prompts[1].melody.map((note) => note.beat)).toEqual([0, 1, 1.5, 2])
    expect(sequenceScore(prompts[1]).events.length).toBeGreaterThan(0)
    expect(oddScore(prompts[2], prompts[2].odd).events.length).toBeGreaterThan(0)
    const oddTune = oddScore(prompts[3], prompts[3].odd)
    expect(oddTune.events.map((event) => event.beat)).toEqual([0, 1, 2, 3])
    expect(oddTune.events.at(-1)?.durationBeats).toBe(2)
    expect(assignmentPrompts(decodeAssignment(code)!)).toEqual(prompts)
    expect(encodeAssignment(week)).toMatch(/^1\./)
  })

  it('rejects malformed authored patterns and tampered links', () => {
    expect(validCustom({ kind: 'rhythm', bpm: 96, beats: [0, 5, 3, 5] })).toBe(false)
    expect(validCustom({ kind: 'melody', bpm: 96, notes: [1, 2, 3, 9], lengths: [1, 1, 1, 1] })).toBe(false)
    expect(validCustom({ kind: 'odd-rhythm', bpm: 96, beats: [1, 5, 3, 5], changedBeat: 1, changedMask: 5 })).toBe(false)
    const invalid: Assignment = { seed: 'abc', title: '', parts: [{ skill: 'rhythm', level: 'custom', count: 1, custom: { kind: 'rhythm', bpm: 96, beats: [0, 5, 3, 5] } }] }
    expect(decodeAssignment(encodeAssignment(invalid))).toBeNull()
    expect(decodeAssignment('2.' + 'A'.repeat(1100))).toBeNull()
  })

  it('shares authored tempo, tuning, and sing-back rounds', () => {
    const authored: Assignment = {
      seed: 'new13', title: 'Try my music', parts: [
        { skill: 'rhythm', level: 'custom', count: 1, custom: { kind: 'tempo', bpm: 92, beats: [1, 5, 3, 5] } },
        { skill: 'tuner', level: 'custom', count: 1, custom: { kind: 'tuner', bpm: 96, notes: [1, 3, 5, 1], lengths: [1, 1, 1, 2], offset: -200 } },
        { skill: 'sequence', level: 'custom', count: 1, custom: { kind: 'sing', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2] } },
      ],
    }
    const code = encodeAssignment(authored)
    expect(code.length).toBeLessThan(1100)
    expect(decodeAssignment(code)).toEqual(authored)
    const prompts = assignmentPrompts(decodeAssignment(code)!)
    expect(prompts.map((prompt) => prompt.skill)).toEqual(['rhythm', 'tuner', 'sequence'])
    if (!prompts[0] || !('custom' in prompts[0]) || prompts[0].custom !== 'tempo'
      || !prompts[1] || !('custom' in prompts[1]) || prompts[1].custom !== 'tuner'
      || !prompts[2] || !('custom' in prompts[2]) || prompts[2].custom !== 'sing') throw new Error('Wrong creator mode')
    expect(prompts[0].rhythm.onsets).toEqual([0, 1, 1.5, 2, 2.25, 3, 3.5])
    expect(rhythmScore(prompts[0].rhythm, { withPattern: true }).events.length).toBeGreaterThan(0)
    expect(prompts[1].offset).toBe(-200)
    expect(sequenceScore(prompts[1].melody).events.length).toBeGreaterThan(0)
    expect(prompts[2].melody.steps).toEqual([1, 2, 3, 1])
    expect(assignmentPrompts(decodeAssignment(code)!)).toEqual(prompts)
    expect(validCustom({ kind: 'tuner', bpm: 100, notes: [1, 2, 3, 1], lengths: [1, 1, 1, 2], offset: 0 })).toBe(false)
    expect(decodeAssignment(encodeAssignment({ ...authored, parts: [{ ...authored.parts[0]!, skill: 'odd' }] }))).toBeNull()
  })
})

it('requires a visible title for new saves and shares while keeping old links playable', () => {
  for (const title of ['', '   ', '\u200B', 'Untitled', ' untitled  CHALLENGE ']) expect(namedChallenge(title)).toBe(false)
  for (const title of ['Beat 1', 'Klänge', '音楽']) expect(namedChallenge(title)).toBe(true)
  expect(decodeAssignment('1.x7f3q2.k2x3.')?.title).toBe('')
})
